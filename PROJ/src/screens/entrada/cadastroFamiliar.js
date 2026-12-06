import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Switch, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import CampoTexto from '../../components/campoTexto';
import { api } from '../../services/api';
import { useContagemRegressiva } from '../../utils/contagemRegressiva';
import { estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import {
  CamposBasicos,
  TelaCadastro,
  useFormularioCadastro,
} from '../../components/formularioCadastro';
import { cores, estilosComuns } from '../../styles/tema';
import { estilosCadastro } from '../../styles/entrada/cadastroStyles';
import {
  formatarTelefone,
  somenteNumeros,
  telefoneValido,
  validarDadosBasicos,
  montarDadosBasicos,
} from '../../utils/formularios';

// Mesma lista do backend (BACKEND/validacoes.js): se mudar aqui, mude lá também.
const PARENTESCOS = ['Filho(a)', 'Neto(a)', 'Cônjuge', 'Irmão(ã)', 'Cuidador(a)', 'Outro'];

const VAZIO = {
  nome: '',
  telefone: '',
  email: '',
  senha: '',
  parentesco: '',
  telefoneAcompanhado: '',
  recebeAlertas: true,
};

function validar(dados) {
  const erros = validarDadosBasicos(dados);
  if (!dados.parentesco) erros.parentesco = 'Escolha quem você é para essa pessoa.';
  if (!telefoneValido(dados.telefoneAcompanhado)) {
    erros.telefoneAcompanhado = 'Digite o telefone da pessoa, com DDD.';
  } else if (somenteNumeros(dados.telefoneAcompanhado) === somenteNumeros(dados.telefone)) {
    erros.telefoneAcompanhado = 'Esse é o seu próprio número. Digite o da pessoa que você vai acompanhar.';
  }
  return erros;
}

const montar = (dados) => ({
  ...montarDadosBasicos(dados),
  perfil: 'familia',
  parentesco: dados.parentesco,
  telefoneAcompanhado: somenteNumeros(dados.telefoneAcompanhado),
  recebeAlertas: dados.recebeAlertas,
});

// Cadastro de familiar / cuidador (perfil "familia").
// Props (todas opcionais):
//   onCadastrar(dados) - chamada quando o formulário está certo (pode devolver uma Promise
//       com { ok, erro, campos }: os erros do servidor aparecem na tela). `dados` já vem pronto para o banco:
//       { nome, telefone, email (ou null), senha, perfil: 'familia',
//         parentesco, telefoneAcompanhado (só números), recebeAlertas (true/false) }
//       -> os três últimos alimentam a tabela vinculos_familia
//   onVoltar, onTenhoConta, onTrocarPerfil - navegação (ou use `navigation`: goBack / 'Login')
//
// A conta é criada em 2 passos (a pessoa acompanhada precisa concordar):
//   1) "Enviar código": o servidor manda um SMS com um código para o celular DELA.
//   2) O familiar pede o código para ela, digita aqui, e aí sim chamamos onCadastrar.
export default function CadastroFamiliar({ onCadastrar, ...navegacao }) {
  // Dados já conferidos que esperam o código. Enquanto não for null, a janela do código fica aberta.
  const [pendente, setPendente] = useState(null);

  // 1º passo: no lugar de criar a conta, o botão do formulário pede o código.
  const pedirCodigo = async (pacote) => {
    const resultado = await api.enviarCodigoFamiliar(pacote);
    if (resultado.ok) setPendente({ pacote, segundos: resultado.segundosParaReenviar ?? 60 });
    return resultado; // se deu erro, o formulário mostra embaixo do campo certo
  };

  const form = useFormularioCadastro({ inicial: VAZIO, validar, montar, onCadastrar: pedirCodigo });
  const { dados, erros, mudar } = form;
  const acompanhadoRef = useRef(null);

  // 2º passo: se o erro não for no código (ex.: telefone já cadastrado),
  // fecha a janela e mostra o erro no formulário.
  const aoErrarFora = (resultado) => {
    setPendente(null);
    form.mostrarErros(resultado);
  };

  return (
    <TelaCadastro
      {...navegacao}
      familia
      titulo="Criar conta de familiar"
      subtitulo="Cadastre-se para acompanhar, de pertinho, quem você cuida."
      textoTrocarPerfil="Eu uso o app: cadastrar como usuário"
      textoBotao="Enviar código"
      textoEnviando="Enviando código..."
      enviando={form.enviando}
      erroGeral={form.erroGeral}
      onCriar={form.cadastrar}
    >
      <JanelaCodigo
        pendente={pendente}
        telefone={dados.telefoneAcompanhado}
        onCadastrar={onCadastrar}
        onFechar={() => setPendente(null)}
        onErroFora={aoErrarFora}
      />
      <CamposBasicos
        dados={dados}
        erros={erros}
        mudar={mudar}
        exemploNome="Ex.: Carlos da Silva"
        rotuloTelefone="Seu telefone (celular)"
      />

      {/* Parentesco */}
      <View>
        <Text style={estilosCadastro.grupoRotulo}>Quem você é para essa pessoa?</Text>
        <View style={estilosCadastro.chips} accessibilityRole="radiogroup">
          {PARENTESCOS.map((opcao) => {
            const escolhido = dados.parentesco === opcao;
            return (
              <Pressable
                key={opcao}
                onPress={() => {
                  mudar('parentesco', opcao);
                  acompanhadoRef.current?.focus(); // já leva para o próximo campo
                }}
                accessibilityRole="radio"
                accessibilityLabel={opcao}
                accessibilityState={{ checked: escolhido }}
                style={[estilosCadastro.chip, escolhido && estilosCadastro.chipAtivo]}
              >
                <Text style={[estilosCadastro.chipTexto, escolhido && estilosCadastro.chipTextoAtivo]}>
                  {opcao}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {erros.parentesco ? (
          <Text accessibilityLiveRegion="polite" style={estilosCadastro.erroGrupo}>
            {erros.parentesco}
          </Text>
        ) : null}
      </View>

      <CampoTexto
        ref={acompanhadoRef}
        rotulo="Telefone da pessoa que você vai acompanhar"
        icone="people-outline"
        valor={dados.telefoneAcompanhado}
        aoMudar={(t) => mudar('telefoneAcompanhado', formatarTelefone(t))}
        erro={erros.telefoneAcompanhado}
        dica="É o número que ela usa no Amparo. Vamos mandar um código por SMS para ela."
        placeholder="(42) 98888-7777"
        keyboardType="phone-pad"
        maxLength={15}
        returnKeyType="done"
        onSubmitEditing={form.cadastrar}
      />

      {/* Alertas */}
      <View style={estilosCadastro.linhaSwitch}>
        <View style={estilosCadastro.linhaSwitchTextos}>
          <Text style={estilosCadastro.linhaSwitchTitulo}>Receber alertas</Text>
          <Text style={estilosCadastro.linhaSwitchDica}>
            Emergências, doses atrasadas e quando ela disser que não está bem.
          </Text>
        </View>
        <Switch
          value={dados.recebeAlertas}
          onValueChange={(v) => mudar('recebeAlertas', v)}
          accessibilityLabel="Receber alertas"
          trackColor={{ false: cores.borda, true: cores.azulMarinho }}
          thumbColor={cores.branco}
        />
      </View>
    </TelaCadastro>
  );
}

// ---------- Janela do código (2º passo) ----------
//   pendente   - { pacote, segundos } quando o SMS foi enviado; null deixa a janela fechada
//   telefone   - telefone da pessoa acompanhada, para mostrar para onde foi o SMS
//   onCadastrar - cria a conta de verdade (vem do fluxoEntrada)
//   onFechar   - "Corrigir meus dados"
//   onErroFora - erro que não é do código: a tela do formulário mostra
function JanelaCodigo({ pendente, telefone, onCadastrar, onFechar, onErroFora }) {
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [segundos, setSegundos] = useContagemRegressiva(); // espera para poder pedir outro SMS

  // Cada vez que a janela abre, começa limpa
  useEffect(() => {
    if (!pendente) return;
    setCodigo('');
    setErro('');
    setAviso('');
    setSegundos(pendente.segundos);
  }, [pendente]);

  const confirmar = async () => {
    if (enviando) return;
    if (codigo.length !== 6) {
      setErro('Digite os 6 números do código.');
      return;
    }
    setEnviando(true);
    setAviso('');
    const resultado = await onCadastrar?.({ ...pendente.pacote, codigo });
    setEnviando(false);
    if (!resultado || resultado.ok !== false) return; // deu certo: o fluxoEntrada leva para o login

    if (resultado.campos?.codigo) setErro(resultado.campos.codigo);
    else onErroFora(resultado);
  };

  const reenviar = async () => {
    if (enviando || segundos > 0) return;
    setEnviando(true);
    setErro('');
    const resultado = await api.enviarCodigoFamiliar(pendente.pacote);
    setEnviando(false);
    if (resultado.ok) {
      setCodigo('');
      setAviso('Enviamos um código novo. O anterior não vale mais.');
      setSegundos(resultado.segundosParaReenviar ?? 60);
    } else if (resultado.status === 429) {
      setErro(resultado.erro);
    } else {
      onErroFora(resultado);
    }
  };

  return (
    <Modal visible={!!pendente} transparent animationType="fade" onRequestClose={onFechar}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={estilosMedicamentos.fundoModal}>
          <View style={estilosMedicamentos.modal} accessibilityViewIsModal>
            <View style={[estilosMedicamentos.modalIcone, { backgroundColor: cores.lilasFundo }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={28} color={cores.lilasEscuro} />
            </View>
            <Text style={estilosMedicamentos.modalTitulo} accessibilityRole="header">
              Peça o código
            </Text>
            <Text style={estilosMedicamentos.modalTexto}>
              Mandamos um SMS com 6 números para {telefone}. Peça para a pessoa ler o código para você.
            </Text>

            <CampoTexto
              rotulo="Código do SMS"
              icone="keypad-outline"
              valor={codigo}
              aoMudar={(t) => {
                setCodigo(somenteNumeros(t).slice(0, 6));
                if (erro) setErro('');
              }}
              erro={erro}
              dica={aviso}
              placeholder="000000"
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={confirmar}
            />

            <Pressable
              onPress={confirmar}
              disabled={enviando}
              accessibilityRole="button"
              accessibilityState={{ busy: enviando, disabled: enviando }}
              style={({ pressed }) => [
                estilosCadastro.botao,
                enviando && estilosCadastro.botaoDesativado,
                pressed && estilosComuns.pressionado,
              ]}
            >
              <Text style={estilosCadastro.botaoTexto}>
                {enviando ? 'Um momento...' : 'Confirmar e criar conta'}
              </Text>
            </Pressable>

            <Pressable
              onPress={reenviar}
              disabled={enviando || segundos > 0}
              accessibilityRole="button"
              accessibilityState={{ disabled: enviando || segundos > 0 }}
            >
              <Text style={[estilosCadastro.rodapeLink, { textAlign: 'center' }, segundos > 0 && { color: cores.textoSuave }]}>
                {segundos > 0 ? `Enviar outro código em ${segundos}s` : 'Enviar outro código'}
              </Text>
            </Pressable>

            <Pressable onPress={onFechar} accessibilityRole="button">
              <Text style={[estilosCadastro.rodapeLink, { textAlign: 'center' }]}>Corrigir meus dados</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
