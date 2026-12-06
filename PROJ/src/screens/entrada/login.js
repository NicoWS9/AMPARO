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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CampoTexto from '../../components/campoTexto';
import { TopoComLogo } from '../../components/cabecalhoCadastro';
import { useAuth } from '../../contexts/AuthContext';
import { cores, estilosComuns } from '../../styles/tema';
import { estilosCadastro } from '../../styles/entrada/cadastroStyles';
import { estilosEntrada } from '../../styles/entrada/entradaStyles';

// Tela de login, com o mesmo visual do cadastro (fundo creme, azul-marinho e dourado).
// Props (vêm do fluxoEntrada):
//   onVoltar       - seta do topo
//   onCriarConta   - link "Criar conta" do rodapé
//   onEsqueciSenha - link "Esqueci minha senha"
export default function Login({ onVoltar, onCriarConta, onEsqueciSenha }) {
  const { entrar } = useAuth();
  const [login, setLogin] = useState(''); // telefone ou e-mail
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState({}); // campo vazio
  const [erro, setErro] = useState('');   // resposta do servidor (ex.: senha incorreta)
  const [carregando, setCarregando] = useState(false);
  const senhaRef = useRef(null);

  async function handleEntrar() {
    if (carregando) return;
    const novos = {};
    if (!login.trim()) novos.login = 'Digite seu telefone ou e-mail.';
    if (!senha) novos.senha = 'Digite sua senha.';
    setErros(novos);
    setErro('');
    if (Object.keys(novos).length > 0) return;

    setCarregando(true);
    try {
      // O AuthContext manda para o servidor (POST /login), que confere no banco
      // e devolve um token. Ao dar certo, o App troca a tela sozinho (usuario deixa de ser null).
      await entrar(login.trim(), senha);
    } catch (e) {
      setErro(e.message); // a mensagem já vem pronta do servidor (ex.: senha incorreta)
      setCarregando(false);
    }
  }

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
          <TopoComLogo onVoltar={onVoltar} />

          <View style={estilosEntrada.titulos}>
            <Text accessibilityRole="header" style={estilosComuns.tituloSerifado}>
              Olá!
            </Text>
            <Text style={estilosCadastro.subtitulo}>Entre na sua conta para continuar.</Text>
          </View>

          <View style={estilosCadastro.formulario}>
            <CampoTexto
              rotulo="Telefone ou e-mail"
              icone="person-outline"
              valor={login}
              aoMudar={(t) => {
                setLogin(t);
                if (erros.login) setErros((e) => ({ ...e, login: undefined }));
              }}
              erro={erros.login}
              placeholder="(42) 99999-8888 ou seu e-mail"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              autoComplete="username"
              returnKeyType="next"
              onSubmitEditing={() => senhaRef.current?.focus()}
            />

            <View>
              <CampoTexto
                ref={senhaRef}
                rotulo="Senha"
                icone="lock-closed-outline"
                senha
                valor={senha}
                aoMudar={(t) => {
                  setSenha(t);
                  if (erros.senha) setErros((e) => ({ ...e, senha: undefined }));
                }}
                erro={erros.senha}
                placeholder="Sua senha"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleEntrar}
              />
              <Pressable
                onPress={onEsqueciSenha}
                hitSlop={8}
                accessibilityRole="button"
                style={estilosEntrada.linkDireita}
              >
                <Text style={estilosEntrada.linkTexto}>Esqueci minha senha</Text>
              </Pressable>
            </View>
          </View>

          {erro ? (
            <Text accessibilityLiveRegion="polite" style={estilosCadastro.erroGeral}>
              {erro}
            </Text>
          ) : null}

          <Pressable
            onPress={handleEntrar}
            disabled={carregando}
            accessibilityRole="button"
            accessibilityLabel="Entrar"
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
              <Text style={estilosCadastro.botaoTexto}>Entrar</Text>
            )}
          </Pressable>

          <View style={estilosCadastro.rodape}>
            <View style={estilosCadastro.rodapeLinha}>
              <Text style={estilosCadastro.rodapeTexto}>Ainda não tem conta?</Text>
              <Pressable onPress={onCriarConta} accessibilityRole="button" accessibilityLabel="Criar conta">
                <Text style={estilosCadastro.rodapeLink}>Criar conta</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
