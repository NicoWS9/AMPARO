// Envio de SMS. Tudo o que depende do serviço de SMS fica só neste arquivo:
// se um dia trocar a SMSGo por outro serviço, só este arquivo muda.
//
// SMSGo (smsgo.com.br): serviço brasileiro. A conta nova ganha 10 SMS grátis (sem cartão);
// depois é pago por SMS (cerca de R$ 0,10 cada).
//
// Sem a chave no .env  -> MODO TESTE: não envia nada, só mostra a mensagem no terminal do backend.
// Com a chave no .env  -> envia o SMS de verdade:
//   SMSGO_KEY=...   (a chave do painel da SMSGo, em "Minha conta > API")
//
// Como a SMSGo funciona: a chave fixa (SMSGO_KEY) é trocada por um "token" que vale 48 horas,
// e é esse token que vai em cada envio. Guardamos o token e só pedimos outro quando ele vence.

const { SMSGO_KEY } = process.env;
const MODO_TESTE = !SMSGO_KEY;
const API = 'https://api.smsgo.com.br/v1';

console.log(
  MODO_TESTE
    ? 'SMS em MODO TESTE: os códigos vão aparecer aqui no terminal, não no celular.'
    : 'SMS pela SMSGo: os códigos vão por SMS de verdade.'
);

let token = null;
let tokenVenceEm = 0;

// Pega um token válido (reaproveita o guardado; pede outro 1 hora antes de vencer)
async function pegarToken() {
  if (token && Date.now() < tokenVenceEm) return token;

  const resposta = await fetch(`${API}/auth/token`, {
    headers: { 'SMSGo-key': SMSGO_KEY },
    signal: AbortSignal.timeout(10000),
  });
  const json = await resposta.json().catch(() => ({}));
  if (!resposta.ok || !json.token) {
    throw new Error(`a SMSGo não aceitou a chave (${resposta.status} ${json.code ?? ''} ${json.message ?? ''})`);
  }
  token = json.token;
  tokenVenceEm = Date.now() + 47 * 60 * 60 * 1000;
  return token;
}

// telefone: só números, com DDD (ex.: '42988887777'). Devolve true se a SMSGo aceitou o envio.
export async function enviarSms(telefone, texto) {
  if (MODO_TESTE) {
    console.log(`\n[SMS para ${telefone}] ${texto}\n`);
    return true;
  }

  try {
    const resposta = await fetch(`${API}/sms/send/single`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await pegarToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: `+55${telefone}`, // formato internacional: +55 + DDD + número
        message: texto,
        smsTypeId: 2, // 2 = código/OTP (entrega imediata)
      }),
      signal: AbortSignal.timeout(10000), // desiste depois de 10 segundos
    });
    const json = await resposta.json().catch(() => ({}));

    if (resposta.status === 401) token = null; // token vencido: pede outro na próxima vez
    if (!resposta.ok || json.error) {
      // ex.: insufficient_balance (acabaram os créditos), validation_error, rate_limited
      const detalhes = (json.errors ?? []).map((e) => `${e.field}: ${e.message}`).join('; ');
      console.error('SMSGo recusou o SMS:', resposta.status, json.code ?? '', json.message ?? '', detalhes);
      return false;
    }
    return true;
  } catch (erro) {
    console.error('Erro ao falar com a SMSGo:', erro.message);
    return false;
  }
}
