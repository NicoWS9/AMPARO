import { useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import CampoTexto from '../../components/campoTexto';
import { TopoComLogo } from '../../components/cabecalhoCadastro';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { formatarTelefone, somenteNumeros, telefoneValido, senhaValida } from '../../utils/formularios';
import { useContagemRegressiva } from '../../utils/contagemRegressiva';
import { cores, estilosComuns } from '../../styles/tema';
import { estilosCadastro } from '../../styles/entrada/cadastroStyles';
import { estilosEntrada } from '../../styles/entrada/entradaStyles';

// "Esqueci minha senha", em 2 etapas na mesma tela:
//   'telefone' - a pessoa digita o telefone e recebe um SMS com o código
//   'nova'     - digita o código e a senha nova; dando certo, já entra no app
// Props (vêm do fluxoEntrada):
//   onVoltar - volta para o login
export default function EsqueciSenha({ onVoltar }) {
  const { entrar } = useAuth();
  const [etapa, setEtapa] = useState('telefone');
  const [telefone, setTelefone] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [aviso, setAviso] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [segundos, setSegundos] = useContagemRegressiva(); // espera para pedir outro SMS
  const senhaRef = useRef(null);

  // Mostra os erros que vieram do servidor embaixo do campo certo
  const mostrarErros = (resultado) => {
    setErros(resultado.campos ?? {});
    setErroGeral(Object.keys(resultado.campos ?? {}).length === 0 ? resultado.erro : '');
  };

  const limparErro = (campo) => {
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }));
  };

  // Etapa 1 (e também o "Enviar outro código")
  async function enviarCodigo() {
    if (carregando) return;
    if (!telefoneValido(telefone)) {
      setErros({ telefone: 'Digite o telefone com DDD. Ex.: (42) 99999-8888' });
      return;
    }
    setErros({});
    setErroGeral('');
    setCarregando(true);
    const resultado = await api.pedirCodigoSenha(somenteNumeros(telefone));
    setCarregando(false);

    if (resultado.ok) {
      if (etapa === 'nova') setAviso('Enviamos um código novo. O anterior não vale mais.');
      setCodigo('');
      setSegundos(resultado.segundosParaReenviar ?? 60);
      setEtapa('nova');
    } else {
      mostrarErros(resultado);
    }
  }

  // Etapa 2: troca a senha e já entra
  async function salvarSenha() {
    if (carregando) return;
    const novos = {};
    if (somenteNumeros(codigo).length !== 6) novos.codigo = 'Digite os 6 números do código.';
    if (!senhaValida(senha)) novos.senha = 'A senha precisa ter pelo menos 6 caracteres.';
    setErros(novos);
    setErroGeral('');
    if (Object.keys(novos).length > 0) return;

    setCarregando(true);
    setAviso('');
    const numero = somenteNumeros(telefone);
    const resultado = await api.trocarSenha({ telefone: numero, codigo, senha });
    if (!resultado.ok) {
      setCarregando(false);
      mostrarErros(resultado);
      return;
    }

    try {
      // Entra direto com a senha nova: o App troca de tela sozinho
      await entrar(numero, senha);
    } catch {
      setCarregando(false);
      Alert.alert('Senha trocada!', 'Agora entre com seu telefone e a senha nova.');
      onVoltar?.();
    }
  }

  // Na etapa 2, a seta volta para a etapa 1 (para corrigir o telefone)
  const voltar = () => {
    if (etapa === 'nova') {
      setEtapa('telefone');
      setErros({});
      setErroGeral('');
      setAviso('');
    } else {
      onVoltar?.();
    }
  };

  const naEtapaNova = etapa === 'nova';

  return (
    <SafeAreaView style={estilosComuns.telaCreme}>
      <StatusBar barStyle="dark-content" backgroundColor={cores.fundoCreme} />
      <KeyboardAvoidingView
        style={estilosCadastro.teclado}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={estilosCadastro.conteudo}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TopoComLogo onVoltar={voltar} />

          <View style={estilosEntrada.titulos}>
            <Text accessibilityRole="header" style={estilosComuns.tituloSerifado}>
              {naEtapaNova ? 'Crie uma senha nova' : 'Esqueceu a senha?'}
            </Text>
            <Text style={estilosCadastro.subtitulo}>
              {naEtapaNova
                ? 'Digite o código que chegou por SMS e escolha a senha nova.'
                : 'Sem problema. Vamos mandar um código por SMS para o celular da sua conta.'}
            </Text>
          </View>

          <View style={estilosCadastro.formulario}>
            {naEtapaNova ? (
              <>
                <View style={estilosEntrada.aviso}>
                  <View style={estilosEntrada.avisoIcone}>
                    <Ionicons name="chatbubble-ellipses-outline" size={20} color={cores.ouro} />
                  </View>
                  <Text style={estilosEntrada.avisoTexto}>
                    Mandamos um SMS para <Text style={estilosEntrada.avisoDestaque}>{telefone}</Text>.
                  </Text>
                </View>

                <CampoTexto
                  rotulo="Código do SMS"
                  icone="keypad-outline"
                  valor={codigo}
                  aoMudar={(t) => {
                    setCodigo(somenteNumeros(t).slice(0, 6));
                    limparErro('codigo');
                  }}
                  erro={erros.codigo}
                  dica={aviso}
                  placeholder="000000"
                  keyboardType="number-pad"
                  maxLength={6}
                  autoComplete="sms-otp"
                  textContentType="oneTimeCode"
                  returnKeyType="next"
                  onSubmitEditing={() => senhaRef.current?.focus()}
                />

                <CampoTexto
                  ref={senhaRef}
                  rotulo="Senha nova"
                  icone="lock-closed-outline"
                  senha
                  valor={senha}
                  aoMudar={(t) => {
                    setSenha(t);
                    limparErro('senha');
                  }}
                  erro={erros.senha}
                  dica="Mínimo de 6 caracteres."
                  placeholder="Crie uma senha"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password-new"
                  textContentType="newPassword"
                  returnKeyType="done"
                  onSubmitEditing={salvarSenha}
                />
              </>
            ) : (
              <CampoTexto
                rotulo="Telefone da sua conta"
                icone="call-outline"
                valor={telefone}
                aoMudar={(t) => {
                  setTelefone(formatarTelefone(t));
                  limparErro('telefone');
                }}
                erro={erros.telefone}
                placeholder="(42) 99999-8888"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                maxLength={15}
                returnKeyType="done"
                onSubmitEditing={enviarCodigo}
              />
            )}
          </View>

          {erroGeral ? (
            <Text accessibilityLiveRegion="polite" style={estilosCadastro.erroGeral}>
              {erroGeral}
            </Text>
          ) : null}

          <Pressable
            onPress={naEtapaNova ? salvarSenha : enviarCodigo}
            disabled={carregando}
            accessibilityRole="button"
            accessibilityState={{ busy: carregando, disabled: carregando }}
            style={({ pressed }) => [
              estilosCadastro.botao,
              carregando && estilosCadastro.botaoDesativado,
              pressed && estilosComuns.pressionado,
            ]}
          >
            {carregando ? (
              <ActivityIndicator color={cores.ouro} />
            ) : (
              <Text style={estilosCadastro.botaoTexto}>
                {naEtapaNova ? 'Salvar e entrar' : 'Enviar código'}
              </Text>
            )}
          </Pressable>

          {naEtapaNova ? (
            <Pressable
              onPress={enviarCodigo}
              disabled={carregando || segundos > 0}
              accessibilityRole="button"
              accessibilityState={{ disabled: carregando || segundos > 0 }}
              style={estilosEntrada.linkCentro}
            >
              <Text style={[estilosEntrada.linkTexto, segundos > 0 && estilosEntrada.linkApagado]}>
                {segundos > 0 ? `Enviar outro código em ${segundos}s` : 'Enviar outro código'}
              </Text>
            </Pressable>
          ) : (
            <View style={estilosCadastro.rodape}>
              <View style={estilosCadastro.rodapeLinha}>
                <Text style={estilosCadastro.rodapeTexto}>Lembrou a senha?</Text>
                <Pressable onPress={onVoltar} accessibilityRole="button" accessibilityLabel="Entrar">
                  <Text style={estilosCadastro.rodapeLink}>Entrar</Text>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
