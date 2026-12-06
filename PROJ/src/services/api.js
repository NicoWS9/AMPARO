// Todas as conversas do app com o servidor ficam aqui.
// Nas telas você usa api.cadastrar(...) sem se preocupar com endereços.
import Constants from 'expo-constants';

const PORTA_SERVIDOR = 3000;
const TEMPO_LIMITE_MS = 10000; // desiste se o servidor não responder em 10 segundos

// Descobre onde está o servidor (o backend), sem você precisar digitar o IP:
//  1) Se existir EXPO_PUBLIC_API_URL no .env.local do app, usa esse valor (manual, tem prioridade).
//  2) Senão, usa o endereço do computador que está rodando o Expo, que o próprio app já conhece.
//     Funciona nos dois notebooks sem mudar nada, desde que o backend rode no mesmo computador do Expo.
//  3) Se nada disso existir, usa localhost (só serve no navegador ou no emulador do iOS).
// Atenção: com o Expo em modo "tunnel" o passo 2 não serve; use o passo 1.
function enderecoDoServidor() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;

  const computador = Constants.expoConfig?.hostUri?.split(':')[0];
  if (computador) return `http://${computador}:${PORTA_SERVIDOR}`;

  return `http://localhost:${PORTA_SERVIDOR}`;
}

const BASE_URL = enderecoDoServidor();

// Token de quem está logado (o AuthContext chama setAuthToken ao entrar/sair).
// Vai automaticamente no cabeçalho de todas as requisições.
let tokenAtual = null;
export function setAuthToken(token) {
  tokenAtual = token;
}

const SEM_CONEXAO =
  'Não foi possível falar com o servidor. Confira se ele está ligado e se o celular está na mesma rede Wi-Fi.';

// Faz a requisição e NUNCA lança erro: sempre devolve
//   { ok: true, ...corpoDaResposta }                        quando deu certo
//   { ok: false, status, erro: 'mensagem', campos: {...} }  quando não deu
// `status` é o código HTTP (ex.: 401 = token inválido). Fica undefined se nem chegou resposta.
// `campos` traz a mensagem de cada campo com problema (ex.: { telefone: 'Esse telefone já está cadastrado.' })
async function requisicao(caminho, { metodo = 'GET', corpo, erroPadrao } = {}) {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    const resposta = await fetch(`${BASE_URL}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(tokenAtual && { Authorization: `Bearer ${tokenAtual}` }),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      signal: controle.signal,
    });
    const json = await resposta.json().catch(() => ({}));
    if (resposta.ok) return { ok: true, ...json };
    return {
      ok: false,
      status: resposta.status,
      erro: json.erro ?? erroPadrao ?? `Erro ${resposta.status}. Tente de novo.`,
      campos: json.campos ?? {},
    };
  } catch {
    return { ok: false, erro: SEM_CONEXAO, campos: {} };
  } finally {
    clearTimeout(relogio);
  }
}

// Cria a conta (usuário ou familiar). Devolve { ok: true, id, perfil } ou { ok: false, erro, campos }.
const cadastrar = (dados) =>
  requisicao('/cadastro', {
    metodo: 'POST',
    corpo: dados,
    erroPadrao: 'Não foi possível criar a conta. Tente de novo.',
  });

// Login com telefone OU e-mail + senha. Diferente das outras, LANÇA erro
// (com a mensagem pronta para mostrar na tela), porque é assim que o AuthContext espera.
// Devolve { token, usuario }.
export async function login(telefoneOuEmail, senha) {
  const resultado = await requisicao('/login', {
    metodo: 'POST',
    corpo: { login: telefoneOuEmail, senha },
    erroPadrao: 'Telefone/e-mail ou senha incorretos.',
  });
  if (!resultado.ok) throw new Error(resultado.erro);
  return { token: resultado.token, usuario: resultado.usuario };
}

// Confere o token salvo (rota protegida GET /me). Devolve { ok: true, usuario } ou { ok: false, status, erro }.
const buscarUsuarioLogado = () => requisicao('/me');

export const api = {
  cadastrar,
  // Cadastro de familiar, 1º passo: manda os dados do formulário e o servidor envia
  // um SMS com o código para o celular da pessoa acompanhada.
  // Devolve { ok: true, segundosParaReenviar } ou { ok: false, erro, campos }
  enviarCodigoFamiliar: (dados) =>
    requisicao('/cadastro/codigo', {
      metodo: 'POST',
      corpo: dados,
      erroPadrao: 'Não foi possível enviar o código. Tente de novo.',
    }),
  // Esqueci a senha, 1º passo: SMS com o código para o telefone cadastrado.
  // Devolve { ok: true, segundosParaReenviar } ou { ok: false, erro, campos }
  pedirCodigoSenha: (telefone) =>
    requisicao('/senha/codigo', {
      metodo: 'POST',
      corpo: { telefone },
      erroPadrao: 'Não foi possível enviar o código. Tente de novo.',
    }),
  // Pedido de ajuda do idoso (tela Emergência). tipo: 'samu' ou 'familia'
  registrarEmergencia: (tipo) =>
    requisicao('/emergencias', { metodo: 'POST', corpo: { tipo } }),
  // "Liguei para o SAMU": confirma o último pedido de SAMU
  confirmarLigacaoSamu: () => requisicao('/emergencias/ligou', { metodo: 'POST' }),
  // "Como você está hoje?" (valor = id de utils/humores.js): { ok: true, familiares: 1 }
  enviarHumor: (valor) =>
    requisicao('/humor', { metodo: 'POST', corpo: { valor }, erroPadrao: 'Não foi possível enviar sua resposta.' }),
  // Painel do familiar: { ok: true, acompanhado, doses, emergencias, humor, atualizadoAs }
  painelFamilia: () =>
    requisicao('/familia/painel', { erroPadrao: 'Não foi possível carregar o painel.' }),
  // Histórico dos últimos 7 dias da pessoa acompanhada:
  // { ok: true, dono, hoje, dias, resumo, porRemedio, atencao } (veja GET /familia/historico)
  historicoFamilia: () =>
    requisicao('/familia/historico', { erroPadrao: 'Não foi possível carregar o histórico.' }),
  // Familiar "cutuca" a pessoa que acompanha: { ok: true, para: 'Nicolas' }
  enviarLembrete: () =>
    requisicao('/familia/lembrete', { metodo: 'POST', erroPadrao: 'Não foi possível enviar o lembrete.' }),
  // Idoso: lembretes novos da família { ok: true, lembretes: [{ id, de, hora }] }
  buscarLembretes: () => requisicao('/lembretes'),
  // Esqueci a senha, 2º passo: { telefone, codigo, senha } -> { ok: true } ou { ok: false, erro, campos }
  trocarSenha: (dados) =>
    requisicao('/senha/nova', {
      metodo: 'POST',
      corpo: dados,
      erroPadrao: 'Não foi possível trocar a senha. Tente de novo.',
    }),
  login,
  buscarUsuarioLogado,
  // Remédios de hoje de quem está logado: { ok: true, medicamentos: [...] }
  listarMedicamentos: () => requisicao('/medicamentos'),
  // Cadastra um remédio. Devolve { ok: true, id } ou { ok: false, erro, campos }
  criarMedicamento: (dados) =>
    requisicao('/medicamentos', {
      metodo: 'POST',
      corpo: dados,
      erroPadrao: 'Não foi possível salvar o remédio. Tente de novo.',
    }),
  // Todos os remédios cadastrados (do idoso, ou da pessoa que o familiar acompanha):
  // { ok: true, dono: { nome }, medicamentos: [{ id, nome, dose, horarios, dias, dataFim }] }
  listarTodosMedicamentos: () =>
    requisicao('/medicamentos/lista', { erroPadrao: 'Não foi possível carregar os remédios.' }),
  // Um remédio, para abrir a edição: { ok: true, medicamento: {...} }
  buscarMedicamento: (id) =>
    requisicao(`/medicamentos/${encodeURIComponent(id)}`, { erroPadrao: 'Não foi possível abrir o remédio.' }),
  // Salva a edição (mesmo corpo do criarMedicamento)
  atualizarMedicamento: (id, dados) =>
    requisicao(`/medicamentos/${encodeURIComponent(id)}`, {
      metodo: 'PUT',
      corpo: dados,
      erroPadrao: 'Não foi possível salvar as alterações. Tente de novo.',
    }),
  // Agenda dos 7 dias a partir de `de` ('AAAA-MM-DD'): { ok: true, medicamentos, compromissos }
  buscarAgenda: (de) => requisicao(`/agenda?de=${encodeURIComponent(de)}`),
  // Cadastra uma consulta/compromisso. Devolve { ok: true, id } ou { ok: false, erro, campos }
  criarCompromisso: (dados) =>
    requisicao('/compromissos', {
      metodo: 'POST',
      corpo: dados,
      erroPadrao: 'Não foi possível salvar o compromisso. Tente de novo.',
    }),
  // Exclui um remédio (o servidor só desliga, dá para desfazer) e desfaz a exclusão
  excluirMedicamento: (medicamentoId) =>
    requisicao(`/medicamentos/${encodeURIComponent(medicamentoId)}`, { metodo: 'DELETE' }),
  restaurarMedicamento: (medicamentoId) =>
    requisicao(`/medicamentos/${encodeURIComponent(medicamentoId)}/restaurar`, { metodo: 'POST' }),
  // Exercícios com os dados dos vídeos do YouTube: { ok: true, exercicios: [...] }
  listarExercicios: () => requisicao('/exercicios'),
  // "Pular esta dose" (fica registrada como pulada hoje)
  pularDose: (horarioId) =>
    requisicao(`/medicamentos/doses/${encodeURIComponent(horarioId)}/pular`, { metodo: 'POST' }),
  // Contatos de apoio: { ok: true, contatos: [...] } / cadastrar um: { ok: true, id }
  listarContatos: () => requisicao('/contatos'),
  criarContato: (dados) =>
    requisicao('/contatos', {
      metodo: 'POST',
      corpo: dados,
      erroPadrao: 'Não foi possível salvar o contato. Tente de novo.',
    }),
  // Marca uma dose (o id é o do horário, vindo de listarMedicamentos) como tomada hoje
  marcarTomado: (horarioId) =>
    requisicao(`/medicamentos/doses/${encodeURIComponent(horarioId)}/tomar`, { metodo: 'POST' }),
  // Ficha médica de quem está logado
  buscarFichaMedica: () => requisicao('/ficha-medica'),
  salvarFichaMedica: (dados) =>
    requisicao('/ficha-medica', {
      metodo: 'PUT',
      corpo: dados,
      erroPadrao: 'Não foi possível salvar a ficha médica. Tente de novo.',
    }),
};