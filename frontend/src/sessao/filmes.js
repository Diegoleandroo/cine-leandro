import { CONFERIDO_EM, FILMES_EXTERNOS, acharPlataforma } from "./plataformas.js";

// Filmes que tocam no player do próprio Cine Leandro (os das outras plataformas
// estão em plataformas.js). Só entram filmes que podem ser exibidos legalmente.
// Os vídeos ficam no Internet Archive (archive.org); aqui só há o endereço de cada um.
//
// Para incluir outro filme, confira ANTES a licença na página dele. Vale:
// - licença aberta (Creative Commons BY), dando o crédito; ou
// - domínio público no Brasil: 70 anos contados do ano seguinte à divulgação (Lei 9.610, art. 44).
//
// mudo: filme do cinema mudo. Toca sem som, porque a trilha dessas cópias foi colocada
// depois e pode ter outro dono. audio: idioma falado (null = sem diálogos).

const CC = { plataforma: "ARCHIVE", licenca: "CC BY 3.0", licencaUrl: "https://creativecommons.org/licenses/by/3.0/deed.pt-br", tipo: "ABERTO", credito: "© Blender Foundation" };
const DP = { plataforma: "ARCHIVE", licenca: null, tipo: "CLASSICO", mudo: true, audio: null };

const DO_ARCHIVE = [
  { ...CC, id: "big-buck-bunny", tmdb: 10378, ano: 2008, minutos: 10, direcao: "Sacha Goedegebure", audio: null, genero: "animacao",
    item: "BigBuckBunny_124", arquivo: "Content/big_buck_bunny_720p_surround.mp4",
    titulo: { PT: "Big Buck Bunny", EN: "Big Buck Bunny", ES: "Big Buck Bunny" },
    sinopse: { PT: "Um coelho gigante e gentil perde a paciência com três roedores valentões e prepara uma revanche.", EN: "A giant, gentle rabbit loses patience with three bullying rodents and plans his payback.", ES: "Un conejo gigante y bondadoso pierde la paciencia con tres roedores abusones y prepara su revancha." } },
  { ...CC, id: "sintel", tmdb: 45745, ano: 2010, minutos: 15, direcao: "Colin Levy", audio: "EN", genero: "fantasia",
    item: "Sintel", arquivo: "sintel-2048-stereo.mp4",
    titulo: { PT: "Sintel", EN: "Sintel", ES: "Sintel" },
    sinopse: { PT: "Uma jovem atravessa o mundo em busca do filhote de dragão que virou seu melhor amigo.", EN: "A young woman crosses the world searching for the baby dragon who became her best friend.", ES: "Una joven cruza el mundo en busca de la cría de dragón que se volvió su mejor amiga." } },
  { ...CC, id: "tears-of-steel", tmdb: 133701, ano: 2012, minutos: 12, direcao: "Ian Hubert", audio: "EN", genero: "ficcao",
    item: "Tears-of-Steel", arquivo: "tears_of_steel_1080p.mp4",
    titulo: { PT: "Tears of Steel", EN: "Tears of Steel", ES: "Tears of Steel" },
    sinopse: { PT: "Em Amsterdã, um grupo tenta salvar o mundo de robôs revivendo um momento do passado.", EN: "In Amsterdam, a team tries to save the world from robots by replaying a moment from the past.", ES: "En Ámsterdam, un equipo intenta salvar el mundo de los robots reviviendo un momento del pasado." } },
  { ...CC, id: "elephants-dream", tmdb: 9761, ano: 2006, minutos: 11, direcao: "Bassam Kurdali", audio: "EN", genero: "animacao",
    item: "ElephantsDream", arquivo: "ed_hd.mp4",
    titulo: { PT: "Elephants Dream", EN: "Elephants Dream", ES: "Elephants Dream" },
    sinopse: { PT: "Proog guia o jovem Emo por dentro de uma máquina imensa e imprevisível.", EN: "Proog guides young Emo through a vast, unpredictable machine.", ES: "Proog guía al joven Emo por el interior de una máquina inmensa e impredecible." } },
  { ...CC, id: "caminandes-llamigos", tmdb: 406956, ano: 2016, minutos: 3, direcao: "Pablo Vazquez", audio: null, genero: "animacao",
    item: "CaminandesLlamigos", arquivo: "Caminandes_ Llamigos-1080p.mp4",
    titulo: { PT: "Caminandes: Llamigos", EN: "Caminandes: Llamigos", ES: "Caminandes: Llamigos" },
    sinopse: { PT: "No inverno da Patagônia, a lhama Koro e um pinguim disputam a última frutinha.", EN: "In the Patagonian winter, Koro the llama and a penguin fight over the last berry.", ES: "En el invierno patagónico, la llama Koro y un pingüino se disputan la última baya." } },
  { ...DP, id: "viagem-a-lua", tmdb: 775, ano: 1902, minutos: 16, direcao: "Georges Méliès", genero: "ficcao",
    item: "le-voyage-dans-la-lune-1902-georges-melies", arquivo: "Le Voyage Dans La Lune - (1902) - Georges Méliès.ia.mp4",
    titulo: { PT: "Viagem à Lua", EN: "A Trip to the Moon", ES: "Viaje a la Luna" }, outros: ["Le Voyage dans la Lune"],
    sinopse: { PT: "Astrônomos viajam até a Lua dentro de uma bala de canhão. Um marco da ficção científica.", EN: "Astronomers ride a cannon shell to the Moon. A landmark of science fiction.", ES: "Unos astrónomos viajan a la Luna dentro de una bala de cañón. Un hito de la ciencia ficción." } },
  { ...DP, id: "grande-roubo-do-trem", tmdb: 5698, ano: 1903, minutos: 12, direcao: "Edwin S. Porter", genero: "faroeste",
    item: "TheGreatTrainRobbery1903_201307", arquivo: "The Great Train Robbery (1903).mp4",
    titulo: { PT: "O Grande Roubo do Trem", EN: "The Great Train Robbery", ES: "Asalto y robo de un tren" },
    sinopse: { PT: "Bandidos assaltam um trem e fogem a cavalo. Um dos primeiros faroestes do cinema.", EN: "Outlaws hold up a train and flee on horseback. One of cinema's first westerns.", ES: "Unos bandidos asaltan un tren y huyen a caballo. Uno de los primeros wésterns del cine." } },
  { ...DP, id: "o-imigrante", tmdb: 47653, ano: 1917, minutos: 20, direcao: "Charles Chaplin", genero: "comedia",
    item: "CC_1917_06_17_TheImmigrant", arquivo: "CC_1917_06_17_TheImmigrant_512kb.mp4",
    titulo: { PT: "O Imigrante", EN: "The Immigrant", ES: "El inmigrante" },
    sinopse: { PT: "Carlitos cruza o Atlântico rumo aos Estados Unidos e se apaixona no caminho.", EN: "The Tramp crosses the Atlantic to the United States and falls in love on the way.", ES: "Charlot cruza el Atlántico rumbo a Estados Unidos y se enamora en el camino." } },
  { ...DP, id: "caligari", tmdb: 234, ano: 1920, minutos: 51, direcao: "Robert Wiene", genero: "terror",
    item: "DasKabinettdesDoktorCaligariTheCabinetofDrCaligari", arquivo: "The_Cabinet_of_Dr._Caligari_512kb.mp4",
    titulo: { PT: "O Gabinete do Dr. Caligari", EN: "The Cabinet of Dr. Caligari", ES: "El gabinete del doctor Caligari" }, outros: ["Das Cabinet des Dr. Caligari"],
    sinopse: { PT: "Numa feira, um hipnotizador apresenta um sonâmbulo que prevê o futuro. Logo começam os crimes.", EN: "At a fair, a hypnotist presents a sleepwalker who predicts the future. Then the crimes begin.", ES: "En una feria, un hipnotizador presenta a un sonámbulo que predice el futuro. Pronto empiezan los crímenes." } },
  { ...DP, id: "nosferatu", tmdb: 653, ano: 1922, minutos: 92, direcao: "F. W. Murnau", genero: "terror",
    item: "Nosferatu1922", arquivo: "Nosferatu.mp4",
    titulo: { PT: "Nosferatu", EN: "Nosferatu", ES: "Nosferatu" }, outros: ["Nosferatu, eine Symphonie des Grauens", "Nosferatu: A Symphony of Horror"],
    sinopse: { PT: "O conde Orlok deixa seu castelo e leva a peste a uma cidade alemã. Um clássico dos vampiros.", EN: "Count Orlok leaves his castle and brings plague to a German town. A vampire classic.", ES: "El conde Orlok deja su castillo y lleva la peste a una ciudad alemana. Un clásico de vampiros." } },
  { ...DP, id: "sherlock-jr", tmdb: 992, ano: 1924, minutos: 45, direcao: "Buster Keaton", genero: "comedia",
    item: "sherlockjr1924_201909", arquivo: "Sherlock Jr. - Buster Keaton (1924) HD [720p].mp4",
    titulo: { PT: "Sherlock Jr.", EN: "Sherlock Jr.", ES: "El moderno Sherlock Holmes" }, outros: ["Bancando o Águia"],
    sinopse: { PT: "Um projecionista sonha que entra no filme e vira um grande detetive.", EN: "A projectionist dreams he steps into the movie and becomes a great detective.", ES: "Un proyeccionista sueña que entra en la película y se convierte en un gran detective." } },
  { ...DP, id: "fantasma-da-opera", tmdb: 964, ano: 1925, minutos: 107, direcao: "Rupert Julian", genero: "terror",
    item: "ThePhantomoftheOpera", arquivo: "Phantom_of_the_Opera_512kb.mp4",
    titulo: { PT: "O Fantasma da Ópera", EN: "The Phantom of the Opera", ES: "El fantasma de la ópera" },
    sinopse: { PT: "Nos porões da Ópera de Paris, um homem mascarado fará de tudo por uma cantora.", EN: "Beneath the Paris Opera, a masked man will do anything for a singer.", ES: "En los sótanos de la Ópera de París, un hombre enmascarado hará lo que sea por una cantante." } },
  { ...DP, id: "a-general", tmdb: 961, ano: 1926, minutos: 79, direcao: "Buster Keaton, Clyde Bruckman", genero: "comedia",
    item: "The_General_Buster_Keaton", arquivo: "The_General.mp4",
    titulo: { PT: "A General", EN: "The General", ES: "El maquinista de La General" },
    sinopse: { PT: "Um maquinista atravessa as linhas inimigas para recuperar sua locomotiva roubada.", EN: "An engineer crosses enemy lines to recover his stolen locomotive.", ES: "Un maquinista cruza las líneas enemigas para recuperar su locomotora robada." } },
  { ...DP, id: "limite", tmdb: 8353, ano: 1931, minutos: 118, direcao: "Mário Peixoto", genero: "drama",
    item: "LimiteMrioPeixoto1931RioDeJaneiroDrama", arquivo: "Limite (Mário Peixoto, 1931, Rio de Janeiro, Drama).mp4",
    titulo: { PT: "Limite", EN: "Limite", ES: "Límite" },
    sinopse: { PT: "Três pessoas à deriva num barco relembram suas vidas. Um clássico do cinema brasileiro.", EN: "Three people adrift in a boat recall their lives. A classic of Brazilian cinema.", ES: "Tres personas a la deriva en un bote recuerdan sus vidas. Un clásico del cine brasileño." } },
];

export const FILMES = [...FILMES_EXTERNOS, ...DO_ARCHIVE];
export { CONFERIDO_EM };

const codificar = (caminho) => caminho.split("/").map(encodeURIComponent).join("/");
export const urlDoVideo = (f) => `https://archive.org/download/${f.item}/${codificar(f.arquivo)}`;
// Página do filme na plataforma de origem.
export const urlDaFonte = (f) =>
  f.url || (f.video ? `https://www.youtube.com/watch?v=${f.video}` : `https://archive.org/details/${f.item}`);
export const abreAqui = (f) => acharPlataforma(f.plataforma).abre === "AQUI";
export const tituloDe = (f, idioma) => (typeof f.titulo === "string" ? f.titulo : f.titulo[idioma]);
export const acharFilme = (filmes, id) => filmes.find((f) => f.id === id);

// O mesmo filme no catálogo do TMDB? Pelo código; se não houver, compara título (sem acentos) e ano, para não
// confundir "Nosferatu" de 1922 com as versões mais novas.
export const simples = (s) => s.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
const titulosDe = (f) => (typeof f.titulo === "string" ? [f.titulo] : [...Object.values(f.titulo), ...(f.outros || [])]);
export function versaoGratis(filmes, filme) {
  const titulo = simples(filme.titulo);
  return (
    filmes.find((f) => f.tmdb && filme.id === `tmdb-${f.tmdb}`) ??
    filmes.find((f) => f.ano && Math.abs(f.ano - filme.ano) <= 1 && titulosDe(f).some((tt) => simples(tt) === titulo)) ??
    null
  );
}

// Outros filmes para mostrar ao lado: primeiro os do mesmo gênero, só os que tocam aqui.
export function sugestoes(filmes, filme, quantas = 8) {
  const outros = filmes.filter((f) => f.id !== filme.id && abreAqui(f));
  const perto = (f) => (f.genero === filme.genero ? 0 : 2) + (f.plataforma === filme.plataforma ? 0 : 1);
  return outros.sort((a, b) => perto(a) - perto(b)).slice(0, quantas);
}
