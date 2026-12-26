// As plataformas da Sessão Grátis. Cada filme diz de qual ela é (campo "plataforma")
// e é ela quem o exibe quando a pessoa clica.
//
// abre: "AQUI"  = toca dentro do Cine Leandro (player próprio ou o do YouTube)
//       "SITE"  = abre a página do filme na plataforma, em outra aba. A Pluto TV e a
//                 Tela Brasil não oferecem player para outros sites, então levamos até lá.

export const PLATAFORMAS = [
  { id: "YOUTUBE", nome: "YouTube", abre: "AQUI", site: "https://www.youtube.com", cor: "#d3222a" },
  { id: "PLUTO", nome: "Pluto TV", abre: "SITE", site: "https://pluto.tv/br/movies/", cor: "#5b3fd6" },
  { id: "TELA_BRASIL", nome: "Tela Brasil", abre: "SITE", site: "https://telabrasil.cultura.gov.br/", cor: "#0b7a4b" },
  { id: "ARCHIVE", nome: "Internet Archive", abre: "AQUI", site: "https://archive.org/details/movies", cor: "#8a5a14" },
];
export const acharPlataforma = (id) => PLATAFORMAS.find((p) => p.id === id);

// Só atalhos para a página inicial: ainda não têm filmes na nossa lista.
export const OUTRAS_PLATAFORMAS = [
  { nome: "Itaú Cultural Play", site: "https://www.itauculturalplay.com.br/" },
  { nome: "Spcine Play", site: "https://www.spcineplay.com.br/" },
  { nome: "Sesc Digital", site: "https://sesc.digital/" },
];

// tmdb: código do filme no TMDB (conferido no Wikidata), usado para mostrar o cartaz oficial.
// Os catálogos mudam: um filme pode sair da plataforma. Atualize a data ao revisar os links.
export const CONFERIDO_EM = "2026-12-22";

const youtube = (canal) => (id, video, titulo, ano, minutos, genero) => ({ id, plataforma: "YOUTUBE", canal, video, titulo, ano, minutos, genero });
const eba = youtube("Canal Eba!");
const europa = youtube("Europa Filmes");
const pluto = (codigo, titulo, ano, minutos, genero, idade, tmdb) => ({ id: `pluto-${codigo}`, plataforma: "PLUTO", url: `https://pluto.tv/br/movies/${codigo}/`, titulo, ano, minutos, genero, idade, tmdb });
const tela = (codigo, titulo, ano, minutos, genero, idade, tmdb) => ({ id: `tela-${codigo}`, plataforma: "TELA_BRASIL", url: `https://telabrasil.cultura.gov.br/obra/${codigo}`, titulo, ano, minutos, genero, idade, tmdb });

export const FILMES_EXTERNOS = [
  // YouTube: canais verificados, com exibição em outros sites permitida pelo dono do vídeo
  eba("yt-lobo-guerreiro-2", "mFMERx2Rojg", "Lobo Guerreiro 2", 2017, 123, "acao"),
  eba("yt-frente-a-frente", "Qv9fBoL6dH0", "Frente a Frente", 2021, 126, "acao"),
  eba("yt-a-garota-dos-seus-sonhos", "8KBrmXhokAI", "A Garota dos seus Sonhos", 2020, 108, "romance"),
  eba("yt-dragoes-de-camelot", "Y7SnkLpE6pw", "Os Dragões de Camelot", 2014, 80, "fantasia"),
  eba("yt-conectado", "WiQQP49C-r8", "Conectado", 2008, 111, "suspense"),
  eba("yt-territorio-hostil", "SqKAtc5h5MY", "Território Hostil", 2022, 94, "faroeste"),
  eba("yt-arn", "zYrUbSy_DI4", "Arn: O Cavaleiro Templário", 2007, 133, "acao"),
  eba("yt-o-substituto", "C_lRxeWLdto", "O Substituto", 2004, 105, "comedia"),
  eba("yt-retroceder-nunca", "D-Y8QCbObdM", "Retroceder Nunca, Render-se Jamais", 1986, 99, "acao"),
  eba("yt-massacre-no-bairro-chines", "mgj2u-zePuA", "Massacre no Bairro Chinês", 2009, 119, "suspense"),
  eba("yt-ressurreicao", "wJM7SpeVER4", "Ressurreição: Retalhos de um Crime", 1999, 107, "suspense"),
  eba("yt-mascara-negra", "e3s3A_9zOXU", "Máscara Negra", 1996, 100, "acao"),
  europa("yt-metanoia", "dQ0pHXTPWws", "Metanoia", 2015, 114, "drama"),
  europa("yt-como-ganhar-na-loteria", "477kQdnTufM", "Como Ganhar na Loteria sem Perder a Esportiva", null, 98, "comedia"),
  europa("yt-o-dono-da-bola", "Nz7KX6LovUM", "O Dono da Bola", null, 90, "comedia"),
  europa("yt-metido-a-bacana", "_OTV_qcqtA8", "Metido a Bacana", null, 91, "comedia"),
  europa("yt-mulheres-a-vista", "OHRZkmHQhck", "Mulheres à Vista", null, 100, "comedia"),
  europa("yt-entrei-de-gaiato", "P6VEn1rsXRA", "Entrei de Gaiato", null, 96, "comedia"),
  europa("yt-de-pernas-pro-ar", "LFyVnJS_R_0", "De Pernas pro Ar", null, 82, "comedia"),

  // Pluto TV: a idade é a que a página de cada filme informa
  pluto("6a907ab1b60195e27e0ac2db", "Cidade de Deus", 2002, 130, "drama", 18, 598),
  pluto("6adbb2ec73415cc4ae66302e", "Curtindo a Vida Adoidado", 1986, 103, "comedia", 12, 9377),
  pluto("69a5acfa4b1996b7d1da47d7", "O Regresso", 2015, 156, "drama", 16, 281957),
  pluto("68f630eb6538cde5668b2b65", "Sr. e Sra. Smith", 2005, 120, "acao", 14, 787),
  pluto("5f86fe7e3bd42e001ac658ea", "Expresso do Amanhã", 2013, 125, "ficcao", 16, 110415),
  pluto("687507c731b656229850c521", "As Crônicas de Spiderwick", 2008, 96, "infantil", 10, 8204),
  pluto("68f63b420966c2fd46f09223", "O Preço do Amanhã", 2011, 109, "ficcao", 14, 49530),
  pluto("5fbe774ec8c57d00131b7cc2", "Um Amor para Recordar", 2002, 102, "romance", 12, 10229),
  pluto("6adb62c4b60195e27ea41115", "Onde os Fracos Não Têm Vez", 2007, 122, "suspense", 12, 6977),
  pluto("600ae8072816a5001aa14742", "Sexta-Feira 13", 2009, 97, "terror", 18, 13207),
  pluto("68067afd09261e27065a09d8", "Cemitério Maldito", 1989, 100, "terror", 18, 8913),
  pluto("6adb7671ed186c2c8515b677", "As Patricinhas de Beverly Hills", 1995, 97, "comedia", 14, 9603),
  pluto("68068ead09261e270663e95a", "Apertem os Cintos... O Piloto Sumiu!", 1980, 87, "comedia", 14, 813),
  pluto("604b923db2b870001a05f802", "Guerra ao Terror", 2008, 126, "acao", 14, 12162),
  pluto("68067dc919d991719f3b8dec", "O Menino do Pijama Listrado", 2008, 90, "drama", 14, 14574),
  pluto("601417c667e9ba001a8405b3", "Os Intocáveis", 1987, 119, "suspense", 14, 117),
  pluto("6a889a91e92f473633de80ae", "Star Trek: Além da Escuridão", 2013, 132, "ficcao", 14, 54138),
  pluto("6aa2d83fe92f473633039740", "Cloverfield: Monstro", 2008, 84, "ficcao", 14, 7191),
  pluto("6aac16f1e92f4736339b3d85", "Aniquilação", 2018, 115, "ficcao", 12, 300668),
  pluto("6aac23997102b85b82f180a1", "O Voo", 2012, 138, "drama", 16, 87502),
  pluto("60de2cfb3988a50013b7258d", "Um Tira da Pesada 3", 1994, 104, "acao", 12, 306),
  pluto("6a0cbd09f667431af6bd991b", "Ela é o Cara", 2006, 105, "comedia", 14, 9655),
  pluto("6a637c89b8b3ee5adad64c3d", "Xuxa e os Trapalhões em O Mistério de Robin Hood", 1990, 88, "infantil", 12),
  pluto("6a6363391de8a69a11e9a0de", "Os Saltimbancos Trapalhões", 1981, 99, "infantil", 12, 88730),
  pluto("5fc4fa2428db6b0013108573", "Cine Gibi 2: O Filme, Turma da Mônica", 2005, 63, "infantil", 6, 238184),
  pluto("600ae7f52816a5001aa1451e", "Hey Arnold! O Filme", 2002, 76, "infantil", 0, 17710),

  // Tela Brasil: dados do catálogo público da plataforma
  tela(725, "Carandiru", 2003, 145, "drama", 16, 8440),
  tela(723, "Olga", 2004, 140, "drama", 14, 34671),
  tela(721, "O Menino e o Mundo", 2014, 80, "animacao", 0, 223706),
  tela(732, "O Que É Isso, Companheiro?", 1997, 113, "suspense", 16, 21253),
  tela(727, "O Quatrilho", 1995, 92, "drama", 14, 67617),
  tela(80, "Deus e o Diabo na Terra do Sol", 1964, 118, "drama", 14, 67612),
  tela(733, "O Grande Circo Místico", 2018, 105, "drama", 16, 397113),
  tela(726, "Orfeu Negro", 1959, 100, "drama", 14, 40423),
  tela(737, "A Hora da Estrela", 1986, 96, "drama", 12, 42031),
  tela(731, "Lixo Extraordinário", 2010, 98, "documentario", 0, 46689),
  tela(321, "Ilha das Flores", 1989, 12, "documentario", 12, 45318),
  tela(600, "Peixonauta, o Filme", 2018, 77, "infantil", 0),
  tela(729, "Cinema, Aspirinas e Urubus", 2005, 104, "drama", 14, 43420),
  tela(81, "Terra em Transe", 1967, 108, "drama", 14, 67062),
  tela(738, "São Paulo, Sociedade Anônima", 1965, 110, "drama", 12, 74360),
  tela(730, "O Sal da Terra", 2014, 110, "documentario", 12, 265297),
  tela(33, "Carnaval Atlântida", 1952, 92, "comedia", 10, 194728),
  tela(34, "O Homem do Sputnik", 1959, 98, "comedia", 0, 194734),
];
