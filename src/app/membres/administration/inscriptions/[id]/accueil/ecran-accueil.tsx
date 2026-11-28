"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, CheckCircle2, CircleAlert, Search, XCircle } from "lucide-react";
import type { EtatAccueil, ResultatEntree } from "@/lib/accueil";
import { encaisserAction, etatAccueilAction, scannerAction, validerEntreeAction } from "./actions";

const MODES = [
  ["COMPTANT", "Comptant"],
  ["INTERAC", "Interac"],
  ["AUTRE", "Autre"],
] as const;

/** Délai pendant lequel un même code relu par la caméra est ignoré (évite les doubles lectures). */
const DELAI_MEME_CODE_MS = 4000;
const RAFRAICHISSEMENT_MS = 8000;

type Detecteur = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };

function bip(succes: boolean) {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = succes ? 880 : 220;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (succes ? 0.15 : 0.4));
    osc.onended = () => void ctx.close();
  } catch {
    // Son indisponible : la couleur et la vibration suffisent.
  }
  navigator.vibrate?.(succes ? 120 : [80, 60, 80, 60, 200]);
}

export function EcranAccueil({ evenementId, etatInitial }: { evenementId: string; etatInitial: EtatAccueil }) {
  const [etat, setEtat] = useState(etatInitial);
  const [resultat, setResultat] = useState<ResultatEntree | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [erreurCamera, setErreurCamera] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [onglet, setOnglet] = useState<"attendus" | "presents">("attendus");

  const video = useRef<HTMLVideoElement>(null);
  const canevas = useRef<HTMLCanvasElement>(null);
  const flux = useRef<MediaStream | null>(null);
  const occupe = useRef(false);
  const dernierCode = useRef<{ texte: string; quand: number }>({ texte: "", quand: 0 });

  const rafraichir = useCallback(async () => {
    const nouvel = await etatAccueilAction(evenementId).catch(() => null);
    if (nouvel) setEtat(nouvel);
  }, [evenementId]);

  useEffect(() => {
    const minuterie = setInterval(() => void rafraichir(), RAFRAICHISSEMENT_MS);
    return () => clearInterval(minuterie);
  }, [rafraichir]);

  const afficher = useCallback(
    (r: ResultatEntree) => {
      setResultat(r);
      bip(r.etat === "ok");
      void rafraichir();
    },
    [rafraichir],
  );

  const traiterCode = useCallback(
    async (texte: string) => {
      const maintenant = Date.now();
      if (occupe.current) return;
      if (texte === dernierCode.current.texte && maintenant - dernierCode.current.quand < DELAI_MEME_CODE_MS) return;
      dernierCode.current = { texte, quand: maintenant };
      occupe.current = true;
      setEnCours(true);
      try {
        afficher(await scannerAction(evenementId, texte));
      } catch {
        afficher({ etat: "refus", message: "Connexion impossible : vérifiez le réseau puis réessayez." });
      } finally {
        setEnCours(false);
        occupe.current = false;
      }
    },
    [afficher, evenementId],
  );

  const arreterCamera = useCallback(() => {
    flux.current?.getTracks().forEach((t) => t.stop());
    flux.current = null;
    setCameraActive(false);
  }, []);

  // Boucle de lecture : BarcodeDetector quand le navigateur le propose (Android), sinon jsQR (iPhone et autres).
  useEffect(() => {
    if (!cameraActive) return;
    let arret = false;
    const Natif = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detecteur }).BarcodeDetector;
    const detecteur = Natif ? new Natif({ formats: ["qr_code"] }) : null;

    const boucle = async () => {
      if (arret) return;
      const v = video.current;
      const c = canevas.current;
      if (v && c && v.readyState >= 2 && !occupe.current) {
        try {
          let texte: string | null = null;
          if (detecteur) {
            texte = (await detecteur.detect(v))[0]?.rawValue ?? null;
          } else {
            const echelle = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
            c.width = Math.round(v.videoWidth * echelle);
            c.height = Math.round(v.videoHeight * echelle);
            const ctx = c.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              texte = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" })?.data ?? null;
            }
          }
          if (texte) await traiterCode(texte);
        } catch {
          // Image illisible : on passe à la suivante.
        }
      }
      setTimeout(() => void boucle(), 180);
    };
    void boucle();
    return () => {
      arret = true;
    };
  }, [cameraActive, traiterCode]);

  useEffect(() => arreterCamera, [arreterCamera]);

  async function demarrerCamera() {
    setErreurCamera(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErreurCamera("Ce navigateur ne donne pas accès à la caméra (le site doit être ouvert en https).");
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      flux.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play();
      }
      setCameraActive(true);
    } catch {
      setErreurCamera("Accès à la caméra refusé. Autorisez-le dans les réglages du navigateur, puis réessayez.");
    }
  }

  async function agir(action: () => Promise<ResultatEntree>) {
    if (occupe.current) return;
    occupe.current = true;
    setEnCours(true);
    try {
      afficher(await action());
    } catch {
      afficher({ etat: "refus", message: "Connexion impossible : vérifiez le réseau puis réessayez." });
    } finally {
      setEnCours(false);
      occupe.current = false;
    }
  }

  const filtre = (l: { nom: string; code: string }) => {
    const q = recherche.trim().toLowerCase();
    return !q || l.nom.toLowerCase().includes(q) || l.code.toLowerCase().includes(q.replace(/\s/g, ""));
  };
  const listeAttendus = etat.attendus.filter(filtre);
  const listePresents = etat.presents.filter(filtre);

  const couleur = {
    ok: "border-aura-green bg-aura-green/10",
    paiement: "border-aura-gold bg-aura-gold/15",
    refus: "border-aura-red bg-aura-red/10",
    inconnu: "border-aura-red bg-aura-red/10",
  };

  return (
    <div className="mt-4 space-y-5">
      {/* Compteurs */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-black/10 p-3">
          <p className="text-2xl font-bold text-aura-green">{etat.personnesPresentes}</p>
          <p className="text-xs text-black/55">présent(s)</p>
        </div>
        <div className="rounded-lg border border-black/10 p-3">
          <p className="text-2xl font-bold text-aura-navy">{etat.personnesAttendues}</p>
          <p className="text-xs text-black/55">attendu(s)</p>
        </div>
        <div className="rounded-lg border border-black/10 p-3">
          <p className="text-2xl font-bold text-[#7a5a00]">{etat.aEncaisser}</p>
          <p className="text-xs text-black/55">à encaisser</p>
        </div>
      </div>

      {/* Résultat du dernier scan */}
      {resultat && (
        <div role="status" aria-live="assertive" className={`rounded-xl border-4 p-4 ${couleur[resultat.etat]}`}>
          <div className="flex items-start gap-3">
            {resultat.etat === "ok" ? (
              <CheckCircle2 size={34} className="shrink-0 text-aura-green" aria-hidden />
            ) : resultat.etat === "paiement" ? (
              <CircleAlert size={34} className="shrink-0 text-[#7a5a00]" aria-hidden />
            ) : (
              <XCircle size={34} className="shrink-0 text-aura-red" aria-hidden />
            )}
            <div className="min-w-0">
              <p className="text-lg font-bold text-aura-navy">{resultat.nom ?? (resultat.etat === "inconnu" ? "Billet inconnu" : "Entrée refusée")}</p>
              {resultat.detail && <p className="text-sm text-black/70">{resultat.detail}</p>}
              <p className="mt-1 font-semibold text-black/80">
                {resultat.message}
                {resultat.montant ? ` Montant : ${resultat.montant}.` : ""}
              </p>
            </div>
          </div>
          {resultat.etat === "paiement" && resultat.inscriptionId && (
            <div className="mt-3">
              <p className="text-sm font-medium text-aura-navy">Encaisser maintenant puis valider l&rsquo;entrée :</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {MODES.map(([mode, libelle]) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={enCours}
                    onClick={() => void agir(() => encaisserAction(resultat.inscriptionId!, mode))}
                    className="rounded-full bg-aura-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {libelle}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button type="button" onClick={() => setResultat(null)} className="mt-3 text-sm font-medium text-aura-navy underline">
            Billet suivant
          </button>
        </div>
      )}

      {/* Caméra */}
      <div className="overflow-hidden rounded-xl bg-black">
        <div className="relative mx-auto aspect-[4/3] max-h-[42vh] w-full sm:aspect-video">
          <video ref={video} playsInline muted className={`h-full w-full object-cover ${cameraActive ? "" : "hidden"}`} />
          <canvas ref={canevas} className="hidden" />
          {cameraActive ? (
            <div aria-hidden className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-white/80" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
              <Camera size={40} aria-hidden />
              <button
                type="button"
                onClick={() => void demarrerCamera()}
                className="rounded-full bg-aura-gold px-6 py-3 text-base font-bold text-aura-navy"
              >
                Démarrer le scan
              </button>
              {erreurCamera && <p className="max-w-xs text-sm text-red-200">{erreurCamera}</p>}
            </div>
          )}
          {enCours && <div className="absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-sm text-white">Vérification…</div>}
        </div>
        {cameraActive && (
          <button type="button" onClick={arreterCamera} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-white/80">
            <CameraOff size={16} aria-hidden /> Arrêter la caméra
          </button>
        )}
      </div>

      {/* Recherche et listes */}
      <div>
        <label className="relative block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" aria-hidden />
          <input
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un nom ou un code"
            aria-label="Rechercher un inscrit"
            className="w-full rounded-lg border border-black/20 py-2.5 pl-9 pr-3 text-base"
          />
        </label>
        <div className="mt-3 flex gap-1 rounded-lg bg-black/5 p-1 text-sm font-semibold">
          {(
            [
              ["attendus", `Pas encore arrivés (${etat.attendus.length})`],
              ["presents", `Présents (${etat.presents.length})`],
            ] as const
          ).map(([cle, libelle]) => (
            <button
              key={cle}
              type="button"
              onClick={() => setOnglet(cle)}
              className={`flex-1 rounded-md px-2 py-2 ${onglet === cle ? "bg-white text-aura-navy shadow" : "text-black/55"}`}
            >
              {libelle}
            </button>
          ))}
        </div>

        <ul className="mt-2 divide-y divide-black/10">
          {(onglet === "attendus" ? listeAttendus : listePresents).map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-aura-navy">{l.nom}</p>
                <p className="text-xs text-black/55">
                  {l.detail} · <span className="font-mono">{l.code}</span>
                </p>
                {l.arrivee ? (
                  <p className="text-xs text-aura-green">
                    Arrivé(e) à {l.arrivee} · validé par {l.valideePar}
                  </p>
                ) : (
                  !l.paye && <p className="text-xs font-semibold text-[#7a5a00]">Paiement non reçu : {l.montant}</p>
                )}
              </div>
              {!l.arrivee && (
                <button
                  type="button"
                  disabled={enCours}
                  onClick={() => void agir(() => validerEntreeAction(l.id))}
                  className="shrink-0 rounded-full border-2 border-aura-navy px-3 py-1.5 text-sm font-semibold text-aura-navy disabled:opacity-50"
                >
                  {l.paye ? "Valider" : "Encaisser"}
                </button>
              )}
            </li>
          ))}
          {(onglet === "attendus" ? listeAttendus : listePresents).length === 0 && (
            <li className="py-6 text-center text-sm text-black/50">
              {onglet === "attendus" ? "Tout le monde est arrivé." : "Personne n’est encore arrivé."}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
