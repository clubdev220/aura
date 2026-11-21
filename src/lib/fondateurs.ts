export type Fondateur = {
  slug: string;
  prenom: string;
  nom: string;
  poste: string;
  photo: string;
  resume: string;
  bio: string[];
  citation?: string;
  // Position verticale du recadrage dans le cercle (0 % = sommet, 100 % = bas)
  cadrage?: string;
};

export const FONDATEURS: Fondateur[] = [
  {
    slug: "flora-zongo",
    prenom: "WEND-NÈYELLÉ FLORA INES",
    nom: "ZONGO",
    poste: "Présidente du conseil d'administration",
    photo: "/images/fondateurs/flora-zongo.webp",
    resume:
      "Juriste en droit des affaires et candidate à la maîtrise à l'Université de Montréal, WEND-NÈYELLÉ FLORA INES ZONGO s'intéresse à la gouvernance, au leadership et à la transformation des organisations. Présidente du Conseil d'administration de L'AURA, elle met sa rigueur juridique et sa vision stratégique au service d'une organisation responsable et tournée vers l'avenir.",
    bio: [
      "Juriste spécialisée en droit des affaires et candidate à la maîtrise à l'Université de Montréal, Flora Inès Wend-Nèyellé Zongo est passionnée par les enjeux de gouvernance, de leadership et de transformation stratégique des organisations.",
      "Reconnue pour sa rigueur et son engagement académique et social, elle s'est illustrée en recevant le prestigieux Prix du juge en chef de la Cour suprême du Canada. Coordinatrice d'un laboratoire de leadership, elle pilote des initiatives axées sur la gouvernance et la prise de décision stratégique au sein d'un organisme à but non lucratif, et maîtrise le droit des affaires appliqué à la structuration, à la conformité et à la pérennité des organisations.",
      "En tant que présidente du Conseil d'administration, elle apporte à L'AURA une vision stratégique et rigoureuse visant à garantir une gouvernance éthique et efficace. Son ambition est d'utiliser le cadre juridique et le leadership stratégique comme des leviers pour bâtir un avenir durable fondé sur la coopération, le partage de compétences et la valorisation des talents entre le Canada et l'Afrique.",
    ],
    citation:
      "Un leadership véritable ne se mesure pas seulement aux décisions prises, mais à la confiance bâtie et à l'avenir rendu possible pour les autres.",
  },
  {
    slug: "adama-goussa",
    prenom: "Adama Gérard",
    nom: "Goussa",
    poste: "Président",
    photo: "/images/fondateurs/adama-goussa.webp",
    resume:
      "Entrepreneur social et promoteur du codéveloppement Canada-Afrique, Adama Gérard GOUSSA œuvre à mobiliser les talents, à rapprocher les communautés et à favoriser l'émergence de leaders engagés. Initiateur et fondateur de L'AURA, il porte une vision de coopération fondée sur le partage des savoirs et la création d'opportunités durables.",
    bio: [
      "Adama Gérard est un entrepreneur social, stratège du développement communautaire et promoteur du dialogue interculturel dont l'engagement s'inscrit à l'intersection du leadership citoyen, de la coopération internationale et du développement économique inclusif.",
      "Formé en philosophie religieuse et en gestion des entreprises à l'Université Catholique de l'Afrique de l'Ouest (UCAO Saint-Michel de Dakar), il porte une vision du leadership fondée sur l'éthique, la responsabilité, le service et la contribution au bien commun. Son parcours reflète une conviction profonde : les communautés prospèrent durablement lorsque les talents sont reconnus, accompagnés et mobilisés autour d'une vision collective.",
      "Au cours des dernières années, il s'est illustré par sa capacité à rassembler des acteurs issus de différents horizons, à créer des espaces de collaboration durable et à développer des initiatives favorisant l'autonomisation des jeunes, l'entrepreneuriat, la participation citoyenne et la valorisation des diasporas africaines.",
      "Reconnu pour son engagement exceptionnel, il a notamment reçu la distinction de « Jeune le plus dynamique de la diaspora », décernée lors de la Nuit de l'Excellence de la Nuit de l'Étudiant à Dakar, au Sénégal.",
      "Son parcours de gouvernance comprend notamment : fondateur et président du Conseil d'administration de la Fédération Internationale Burkinabè des Entrepreneurs Émergents (FIBEE) de 2019 à 2024 ; coordonnateur de FAKIZE Internationale, organisme établi à New York, depuis 2019 ; initiateur du Grand Rassemblement de la Diaspora Burkinabè à Montréal ; secrétaire général de l'Association des Burkinabè du Grand Montréal (ABGM) de 2024 à 2026 ; membre fondateur de la Chambre de commerce Burkina-Canada ; membre actif de l'Union Panafricaine de la Jeunesse Africaine.",
      "Son expertise s'étend également aux domaines de la diplomatie internationale, du protocole diplomatique et des relations institutionnelles. À travers des stages, des mandats de bénévolat et sa participation à des rencontres de haut niveau réunissant représentants gouvernementaux, organisations internationales, acteurs économiques et leaders communautaires, il a développé une solide compréhension des mécanismes de coopération, de négociation, de représentation et de gouvernance interculturelle.",
      "Cette expérience lui permet aujourd'hui d'agir comme facilitateur entre les communautés, les institutions et les partenaires stratégiques, avec une approche fondée sur l'écoute, le respect mutuel et la recherche de solutions à impact durable.",
      "Reconnu pour son aptitude à accompagner la relève, il a également présidé plusieurs jurys de compétitions de projets économiques, entrepreneuriaux et culturels, tout en initiant des programmes d'art oratoire destinés à renforcer les compétences en leadership, en communication publique et en engagement citoyen auprès de la jeunesse africaine.",
      "Parallèlement à ses engagements institutionnels, il évolue dans le milieu du mannequinat professionnel et a participé à plusieurs collections présentées au Canada et à l'international. Cette dimension de son parcours témoigne de son intérêt pour le rayonnement culturel, la représentation positive de la diversité et la promotion de l'excellence sous toutes ses formes.",
      "C'est de la rencontre entre ses expériences associatives, entrepreneuriales, internationales et humaines qu'est née L'AURA. Fondée avec des partenaires partageant une même ambition de transformation sociale, l'organisation vise à révéler le potentiel humain, favoriser l'émergence d'une nouvelle génération de leaders et renforcer les passerelles de collaboration entre le Canada, l'Afrique et les diasporas.",
      "Son action repose sur une conviction simple mais ambitieuse : les talents constituent la ressource la plus stratégique d'une société et leur mise en réseau représente l'un des plus puissants leviers de développement collectif.",
      "Par son engagement, son sens du rassemblement et sa capacité à mobiliser différents milieux autour d'objectifs communs, Adama Gérard contribue à faire émerger une nouvelle génération de leaders africains et canadiens engagés dans la construction d'un espace de coopération plus inclusif, plus innovant et plus durable.",
    ],
    citation:
      "Le véritable développement commence lorsque les talents se rencontrent, les idées se partagent et les communautés avancent ensemble.",
  },
  {
    slug: "manuella-ouedraogo",
    prenom: "Josée Manuella",
    nom: "Ouedraogo",
    poste: "Vice-présidente",
    photo: "/images/fondateurs/manuella-ouedraogo.webp",
    resume:
      "Ingénieure en systèmes d'information, Josée Manuella OUEDRAOGO s'intéresse au numérique, à l'innovation et aux initiatives qui ouvrent de nouvelles perspectives à la jeunesse. En tant que vice-présidente de L'AURA, elle contribue à rapprocher les talents et les opportunités entre le Canada et l'Afrique pour construire un avenir plus inclusif.",
    bio: [
      "Ingénieure en systèmes d'information, elle nourrit un intérêt marqué pour le numérique, l'innovation et toutes les initiatives qui favorisent l'émergence d'opportunités durables pour la jeunesse et les communautés. Son parcours professionnel l'a convaincue que les idées révèlent tout leur potentiel lorsqu'elles sont partagées, enrichies par l'intelligence collective et mises au service du bien commun.",
      "À titre de vice-présidente de L'AURA, elle s'engage à contribuer avec dynamisme, écoute et bienveillance au rapprochement des talents, des expertises et des opportunités entre le Canada et l'Afrique. Son ambition est de participer à la construction de passerelles porteuses de valeur, afin de générer un impact concret, inclusif et durable au bénéfice de nos communautés.",
    ],
    citation:
      "Les grandes transformations naissent d'une vision partagée, de talents réunis et du courage d'agir ensemble pour faire la différence.",
  },
  {
    slug: "yacine-forgo",
    prenom: "FORGO BAYIMA YACINE",
    nom: "OUZZEFATH",
    poste: "Trésorière",
    photo: "/images/fondateurs/forgo-yacine.webp",
    resume:
      "Étudiante en biologie à l'Université du Québec à Chicoutimi, FORGO BAYIMA YACINE OUZZEFATH se distingue par sa discipline, son sens des responsabilités et son engagement associatif. En tant que trésorière de L'AURA, elle souhaite promouvoir une gestion financière rigoureuse et soutenir les initiatives qui renforcent la solidarité entre le Canada et l'Afrique.",
    bio: [
      "Étudiante en troisième année de baccalauréat en biologie à l'Université du Québec à Chicoutimi (UQAC), Bayima Yacine Forgo Ouzzefath se distingue par sa rigueur, son sens des responsabilités et son engagement associatif. Formée au Prytanée militaire de Kadiogo (PMK), au Burkina Faso, de 2015 à 2022, où elle a obtenu un baccalauréat série A4, elle a développé des valeurs de discipline, de persévérance et de leadership.",
      "Elle a ensuite occupé les fonctions de secrétaire générale adjointe, puis de secrétaire générale de l'Amicale des Anciens Enfants de Troupe du Burkina Faso - Section universitaire (AAET-SU-BF) pendant deux ans, de 2022 à 2024. À l'UQAC, elle est également vice-présidente aux affaires pédagogiques, contribuant à la représentation des étudiants et à l'amélioration de la vie universitaire.",
      "En tant que trésorière, elle souhaite contribuer à une gestion financière rigoureuse et transparente, tout en approfondissant ses connaissances en comptabilité et en gestion. Attachée aux valeurs de solidarité et de codéveloppement entre le Canada et l'Afrique, elle aspire à soutenir les projets de L'AURA et à participer activement à son rayonnement.",
    ],
    citation:
      "La confiance se construit dans la rigueur, la solidarité se traduit dans les actes et chaque contribution compte pour faire grandir un projet collectif.",
  },
  {
    slug: "afoussiata-bakouan",
    prenom: "Afoussiata",
    nom: "Bakouan",
    poste: "Secrétaire générale",
    photo: "/images/fondateurs/afoussiata-bakouan.jpeg",
    resume:
      "Journaliste et consultante en communication stratégique, Afoussiata BAKOUAN est titulaire d'un Master Recherche en Sciences de l'Information et de la Communication (mention Bien) de l'IPERMIC / Université Joseph Ki-Zerbo. Elle met sa rigueur analytique et son expertise des médias, de la recherche et de la communication au service de L'AURA comme secrétaire générale.",
    bio: [
      "Titulaire d'un Master Recherche en Sciences de l'Information et de la Communication (mention Bien) obtenu à l'IPERMIC / Université Joseph Ki-Zerbo, Afoussiata Bakouan combine une solide expertise académique à une expérience pratique reconnue dans les domaines des médias, de la recherche et de la communication stratégique.",
      "Son parcours professionnel est marqué par des expériences significatives en journalisme : ancienne reporter à l'Agence d'Information du Burkina (AIB), où elle a activement contribué à la rédaction de dépêches, à la production de reportages et aux conférences de rédaction.",
      "En communication, elle a été assistante en communication au sein de l'agence NOVACOM, où elle élabore des stratégies de communication, pilote l'animation web et conçoit des supports visuels publicitaires.",
      "En recherche et enquêtes de terrain, elle a mené des travaux d'enquêtes analytiques pour le Centre d'Analyse des Politiques Économiques et Sociales (CAPES), notamment sur les filières agricoles et sur des thématiques liées à la gouvernance politique et au panafricanisme.",
      "Rigoureuse, analytique et passionnée par l'impact des médias sur les dynamiques sociales et politiques, Afoussiata s'intéresse tout particulièrement à la lutte contre la désinformation, à l'éducation aux médias et aux questions de genre et de transformation sociale. Très engagée dans la vie associative (notamment au sein du Mouvement Femina, de la JCI et d'initiatives pour le bien-être de la femme), elle met ses compétences au service de projets de développement, de recherche et de communication innovante.",
    ],
  },
  {
    slug: "josephine-narindrananahary",
    prenom: "Joséphine",
    nom: "NARINDRANANAHARY",
    poste: "Secrétaire générale adjointe",
    photo: "/images/fondateurs/josephine-narindrananahary-portrait.jpg",
    resume:
      "Titulaire d'un Master en communication et management des services de l'Université Hassan II de Casablanca, Joséphine NARINDRANANAHARY exerce comme comptable au Maroc. Forte d'une expérience en gouvernance associative et en gestion transparente des ressources, elle rejoint L'AURA comme secrétaire générale adjointe.",
    bio: [
      "Titulaire d'un Master en communication et management des services de l'Université Hassan II de Casablanca, Joséphine Narindrananahary exerce actuellement comme comptable au Maroc. Son parcours professionnel et associatif lui a permis de cultiver une approche rigoureuse, structurée et axée sur la conformité, avec la conviction que la confiance et la crédibilité d'une organisation se bâtissent dans la rigueur et la constance.",
      "Son parcours est avant tout guidé par une conviction profonde : une communauté ne grandit que si elle s'organise, se fait confiance et rend des comptes à ses membres. Originaire de Madagascar, elle s'est engagée très tôt au service de la diaspora malgache au Maroc. Elle a été successivement trésorière de la communauté malgache d'Oujda (2019-2020), trésorière de l'Association des étudiants catholiques au Maroc (AECAM, 2020-2021), puis commissaire aux comptes de la communauté malgache de Casablanca (2022-2023). Ces responsabilités lui ont permis de développer une solide expertise en gouvernance associative, en gestion transparente des ressources et en mobilisation des membres autour d'un projet commun.",
      "C'est avec ce même engagement qu'elle rejoint L'AURA en tant que secrétaire générale adjointe. Elle aspire à mettre sa rigueur et son expérience de la gouvernance au service du fonctionnement de l'organisation, à veiller à la bonne tenue des instances, à assurer le suivi des décisions et à favoriser une communication fluide avec les membres et les partenaires. Portée par les valeurs d'excellence et de solidarité, elle souhaite contribuer à bâtir une organisation solide, capable de porter durablement l'ambition de codéveloppement entre le Canada et l'Afrique.",
    ],
    citation:
      "Une communauté ne grandit que si elle s'organise, se fait confiance et rend des comptes à ses membres.",
  },
  {
    slug: "yaya-etiabi",
    prenom: "Yaya",
    nom: "Etiabi",
    poste: "Directeur scientifique et des contenus thématiques",
    photo: "/images/fondateurs/yaya-etiabi.webp",
    resume:
      "Docteur en informatique et expert en intelligence artificielle, télécommunications et innovation numérique, Yaya ETIABI met la science et le savoir au service du progrès. Au sein de L'AURA, il veille à la qualité scientifique des contenus et encourage les collaborations entre les milieux académiques, technologiques et internationaux.",
    bio: [
      "Docteur en informatique, Yaya Etiabi est un expert en intelligence artificielle, en télécommunications et en innovation numérique. Son parcours allie recherche scientifique, enseignement supérieur et développement des compétences, avec une forte implication dans la production et la diffusion des connaissances scientifiques et technologiques.",
      "À travers ses activités académiques et professionnelles, il contribue activement à la vulgarisation scientifique, à la formation des talents et à la promotion de l'excellence en recherche appliquée. Son expertise couvre notamment les technologies émergentes, les systèmes intelligents et les enjeux liés à la transformation numérique.",
      "Au sein de L'AURA, il assure la direction scientifique et la coordination des contenus thématiques. À ce titre, il veille à la qualité intellectuelle des programmes, oriente les réflexions stratégiques de l'organisation et contribue au développement de partenariats scientifiques, académiques et de recherche entre le Canada, l'Afrique et les autres espaces de coopération internationale. Son action vise à renforcer les passerelles entre savoirs, innovation et développement durable au service des communautés.",
    ],
    citation:
      "La connaissance prend toute sa valeur lorsqu'elle dépasse les frontières des laboratoires pour transformer concrètement la société.",
    cadrage: "10%",
  },
  {
    slug: "philippe-yameogo",
    prenom: "Philippe",
    nom: "Yameogo",
    poste: "Directeur de l'ingénierie financière et des levées de fonds",
    photo: "/images/fondateurs/ingenieur-hydraulique.webp",
    resume:
      "Ingénieur en génie hydraulique et chercheur en hydrométéorologie à l'UQAM, il associe rigueur scientifique, analyse quantitative et gestion de projets. Au sein de L'AURA, il œuvre à structurer des financements durables et à mobiliser les partenariats nécessaires à la réalisation des ambitions de l'organisation.",
    bio: [
      "Ingénieur en génie hydraulique de formation et chercheur au doctorat en hydrométéorologie à l'Université du Québec à Montréal (UQAM), il a développé une approche méthodique, rigoureuse et axée sur la résolution de problèmes complexes.",
      "En tant que directeur de l'ingénierie financière et des levées de fonds de L'AURA, il transpose cette rigueur scientifique et cette capacité d'analyse quantitative au cœur de la stratégie financière de l'organisation, avec l'objectif de garantir la pérennité des projets en concevant des modèles de financement durables et structurés.",
      "Son parcours est également guidé par une conviction profonde : mettre ses compétences au service d'initiatives porteuses de sens. Il a assuré des responsabilités de leadership associatif, notamment en tant que président de l'AMESE-IAV (2021-2022) et membre du Comité des relations internationales de l'AJPD-BF (section France). Ces expériences lui ont permis de développer une solide expertise en gestion de projets, en mobilisation de partenaires et en gouvernance.",
      "Aujourd'hui, c'est avec cette même énergie et ces valeurs d'excellence et de solidarité qu'il pilote la recherche d'investissements et le partenariat financier pour propulser la mission de L'AURA.",
    ],
    citation:
      "Un projet porteur de sens devient une réalité durable lorsque la vision s'accompagne de stratégie, de rigueur et de moyens pour agir.",
    cadrage: "25%",
  },
  {
    slug: "afou-coulibaly",
    prenom: "Afou",
    nom: "Coulibaly",
    poste: "Directrice des projets audiovisuels et de la diplomatie culturelle",
    photo: "/images/fondateurs/afou-coulibaly.webp",
    resume:
      "Passionnée par l'audiovisuel, les industries créatives et la diplomatie culturelle, Afou Coulibaly œuvre à valoriser les talents, les identités et les patrimoines africains. À L'AURA, elle développe des initiatives qui font de la culture un levier de dialogue, de rayonnement et de rapprochement entre les peuples.",
    bio: [
      "Passionnée par l'audiovisuel, l'animation culturelle et les industries créatives, Afou Coulibaly met son expertise et son engagement au service de la valorisation des talents, des cultures et des patrimoines africains. Convaincue que l'art et la culture constituent de puissants vecteurs de dialogue, de cohésion sociale et de rayonnement international, elle œuvre à la conception et à la mise en œuvre de projets innovants à fort impact culturel.",
      "Forte d'un parcours alliant communication, gestion de projets et production audiovisuelle, elle s'investit dans le développement d'initiatives qui favorisent la promotion des identités culturelles africaines et la mise en lumière des créateurs émergents. Son approche repose sur la création de passerelles entre les communautés, les institutions et les acteurs du secteur culturel afin de renforcer les échanges et la diplomatie culturelle.",
      "Au sein de L'AURA, elle occupe les fonctions de directrice des projets audiovisuels et de la diplomatie culturelle, où elle contribue à la stratégie de rayonnement de l'organisation par le développement de contenus audiovisuels, la promotion des expressions artistiques et la mise en valeur du patrimoine culturel africain à l'échelle nationale et internationale.",
      "Animée par une vision résolument tournée vers l'innovation, l'excellence et l'ouverture sur le monde, elle aspire à faire de la culture un levier de développement, d'influence positive et de rapprochement entre les peuples.",
    ],
    citation:
      "La culture est une voix qui traverse les frontières, révèle nos richesses et rapproche les peuples au-delà de leurs différences.",
  },
  {
    slug: "espoir-millogo",
    prenom: "Espoir Sogodo",
    nom: "Millogo",
    poste: "Directeur des communications et des affaires culturelles",
    photo: "/images/fondateurs/espoir-millogo.webp",
    resume:
      "Passionné par la communication stratégique, l'engagement citoyen et le développement communautaire, Espoir Sogodo Millogo met son expertise et son leadership au service de la visibilité de L'AURA et de la promotion du dialogue interculturel et des talents.",
    bio: [
      "Passionné par la communication stratégique, l'engagement citoyen et le développement communautaire, Espoir Sogodo Millogo met son expertise et son leadership au service de plusieurs organisations œuvrant au rayonnement des communautés africaines et de la diversité culturelle au Canada.",
      "Au sein de L'AURA, il occupe les fonctions de directeur des communications et des affaires culturelles, où il contribue à la visibilité de l'organisation, au développement des partenariats et à la promotion des initiatives favorisant l'inclusion, le dialogue interculturel et la valorisation des talents.",
      "Très engagé dans la vie associative, il est également trésorier de l'Association des Burkinabè du Saguenay-Lac-Saint-Jean (ABSAG), après y avoir exercé les responsabilités de chargé des communications à compter de juillet 2025. Son implication constante témoigne de son attachement au renforcement du tissu communautaire et à la mobilisation citoyenne.",
      "Parallèlement, il s'investit bénévolement auprès de plusieurs organismes, notamment l'Association Tianuni et la Coupe d'Afrique des Nations (CAN) du Saguenay, où il participe activement à la promotion de la culture, à l'intégration des nouveaux arrivants et au développement d'initiatives rassembleuses.",
    ],
    citation:
      "La rigueur dans l'action et la force de l'engagement collectif sont les fondations des projets qui durent.",
  },
  {
    slug: "gael-ouedraogo",
    prenom: "Gaël",
    nom: "Ouedraogo",
    poste: "Chargé des affaires administratives, de l'organisation et de la logistique",
    photo: "/images/fondateurs/gael-ouedraogo.webp",
    resume:
      "Professionnel de la santé et de la sécurité dans les secteurs minier et industriel, Gaël OUÉDRAOGO s'appuie sur son expertise en environnement, en amélioration continue et en gestion des urgences. Cofondateur de L'AURA, il contribue à l'organisation et à la planification des activités au service de la coopération entre l'Afrique et le Canada.",
    bio: [
      "Professionnel de la santé et sécurité opérant dans le secteur minier et industriel depuis 2024, Gaël est titulaire d'une maîtrise en environnement, santé et gestion des catastrophes de l'Université de Montréal et d'un baccalauréat en industries chimiques et agroalimentaires de l'Université Cheikh-Anta-Diop de Dakar. Il déploie son expertise dans l'optimisation des pratiques, l'amélioration continue et les mesures d'urgence.",
      "Reconnu pour son esprit d'initiative, il est très actif au sein de sa communauté burkinabè ; il dirige des associations au Canada et est cofondateur de L'AURA, une OBNL qui prône l'excellence et la coopération entre l'Afrique et le Canada.",
    ],
    citation:
      "La rigueur dans l'action et la force de l'engagement collectif sont les fondations des projets qui durent.",
  },
  {
    slug: "david-ouangrawa",
    prenom: "David Modeste",
    nom: "Ouangrawa",
    poste: "Conseiller aux affaires stratégiques et au rayonnement numérique",
    photo: "/images/fondateurs/david-ouangrawa.webp",
    resume:
      "Gestionnaire et entrepreneur multidisciplinaire, David Modeste Ouangrawa conjugue stratégie numérique, gestion, audiovisuel et enseignement pour renforcer les partenariats structurants entre le Canada et l'Afrique.",
    bio: [
      "Gestionnaire et entrepreneur multidisciplinaire établi à Drummondville, au Québec, David Modeste Ouangrawa conjugue la stratégie numérique, la gestion financière, l'audiovisuel, les opérations et l'enseignement.",
      "Fort d'une expérience professionnelle acquise tant au Canada qu'en Afrique de l'Ouest, il met son leadership au service du codéveloppement, du partage des connaissances et de la construction de partenariats structurants entre le Canada et l'Afrique.",
      "Depuis 2023, il œuvre en tant que réalisateur chez CO Digitale, où il pilote la couverture médiatique d'événements, de salons et de festivals à Montréal, la production de webséries et de courts métrages, ainsi que le développement de contenus numériques Canada-Afrique. Entre 2019 et 2023, il a exercé comme assistant caméra pour Téléfix Production, collaborant à des séries télévisées diffusées sur TVA et V télé, de même qu'à des vidéos corporatives pour les villes de Montréal et Gatineau.",
      "De 2015 à 2017, il a occupé les fonctions de directeur administratif et culturel au sein de la Troupe Théâtre de l'Espoir, gérant contrats, planification et coordination d'équipes artistiques. Il s'est également illustré à travers une expérience complémentaire en logistique, transport et télécommunications.",
      "Parallèlement à ses activités de gestion, d'orientation stratégique et de production, il s'investit activement dans le développement de projets et d'initiatives d'envergure, notamment LAADOWOOD, le Studio Voix d'Afrique, Sahel Canada Market et Amina Transferts.",
    ],
    citation:
      "La rigueur dans l'action et la force de l'engagement collectif sont les fondations des projets qui durent.",
  },
  {
    slug: "relwende-sylvie-lingani",
    prenom: "Relwendé Sylvie",
    nom: "LINGANI",
    poste: "Directrice des partenariats et du développement économique",
    photo: "/images/fondateurs/sylvie-linganie.jpeg",
    resume:
      "Forte d'un parcours riche et diversifié à l'intersection de l'administration, de la gestion de projets et des relations institutionnelles, Relwendé Sylvie LINGANI apporte à l'AURA une expertise opérationnelle de premier plan et un sens aigu de l'organisation stratégique. À la tête des partenariats et du développement économique, elle tisse des ponts solides entre les partenaires institutionnels et les communautés.",
    bio: [
      "Forte d'un parcours riche et diversifié à l'intersection de l'administration, de la gestion de projets et des relations institutionnelles, Relwendé Sylvie LINGANI apporte à l'AURA une expertise opérationnelle de premier plan et un sens aigu de l'organisation stratégique.",
      "Diplômée en géographie et d'une spécialisation en technologies appliquées à la bureautique et à l'administration médicale du Collège CDI de Montréal, elle combine une rigueur analytique pointue avec une solide maîtrise des environnements administratifs complexes.",
      "Son expérience professionnelle se distingue par des responsabilités exercées au sein d'institutions de santé et de structures de services de premier plan, notamment auprès du CIUSSS du Nord-de-l'Île-de-Montréal, où elle a piloté la coordination de flux administratifs, la gestion de projets logistiques et l'accueil des usagers avec un grand professionnalisme. Sa maîtrise des outils technologiques de pointe et sa capacité à structurer des processus de communication rigoureux constituent des atouts précieux pour le rayonnement de l'AURA.",
      "Au-delà de ses compétences managériales, Relwendé Sylvie LINGANI se distingue par un engagement associatif et communautaire de longue date. Active dans la promotion de la santé, le leadership jeunesse et les initiatives culturelles depuis ses années au sein du Réseau Africain Jeunesse Santé et Développement (RAJS/BF), où elle a été récompensée par de multiples distinctions nationales en poésie et en art dramatique, elle incarne les valeurs de solidarité, d'inclusion et de dialogue interculturel prônées par l'organisation.",
      "À la tête des partenariats et du développement économique et administratif, elle met son leadership, son empathie et son esprit d'équipe au service de la croissance durable de l'AURA, contribuant activement à tisser des ponts solides entre les partenaires institutionnels et les communautés.",
    ],
    cadrage: "25%",
  },
  {
    slug: "abdoul-hamidou-compaore",
    prenom: "Abdoul Hamidou",
    nom: "COMPAORÉ",
    poste: "Conseiller en intelligence artificielle et transformation numérique",
    photo: "/images/fondateurs/abdoul-hamidou-compaore.jpg",
    resume:
      "Développeur full stack et consultant en intelligence artificielle, Abdoul Hamidou COMPAORÉ aide les entreprises à intégrer l'IA dans leurs plateformes et conçoit des sites web et des applications sur mesure. Établi au Saguenay et actif entre le Canada et le Burkina Faso, il met son expertise numérique au service du codéveloppement entre le Canada et l'Afrique.",
    bio: [
      "Développeur full stack et consultant en intelligence artificielle établi au Saguenay, au Québec, Abdoul Hamidou COMPAORÉ accompagne les entreprises dans l'intégration de l'IA à leurs plateformes et à leurs processus. Il conçoit des sites web, des applications sur mesure et des solutions d'automatisation, dont des agents IA autonomes.",
      "Cofondateur de CO Digitale, une agence de marketing numérique et d'IA, il a développé depuis 2024 des sites et des applications pour plusieurs entreprises et organisations, notamment Expedition Xpress, la CCIBC et CIE Canada. Actif entre le Canada et le Burkina Faso, il est aussi cofondateur du Studio Voix d'Afrique, pour lequel il a mis en place l'infrastructure technique et les outils d'IA.",
      "Membre fondateur de L'AURA, il met ses compétences au service de la plateforme numérique et du rayonnement de l'organisation. Il croit que la technologie, lorsqu'elle est accessible et bien pensée, peut rapprocher les talents et les opportunités entre le Canada et l'Afrique.",
    ],
    citation:
      "La technologie prend tout son sens lorsqu'elle met le talent et les idées à la portée de tous.",
  },
];


export function trouverFondateur(slug: string): Fondateur | undefined {
  return FONDATEURS.find((f) => f.slug === slug);
}
