import { useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, KeyboardAvoidingView, Platform, Alert, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Contact, requestPermissionsAsync } from 'expo-contacts';

import CampoTexto from '../../components/campoTexto';
import { useFormularioCadastro } from '../../components/formularioCadastro';
import { useAlturaBarra } from '../../components/BarraInferior';
import { api } from '../../services/api';
import { corMedicamentos as COR, estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import { estilosNovoMedicamento as estilos } from '../../styles/usuario/novoMedicamentoStyles';
import { estilosCadastro } from '../../styles/entrada/cadastroStyles';
import { formatarTelefone, validarContato, montarContato } from '../../utils/formularios';

// Os nomes dos campos são iguais aos do servidor: um erro vindo dele aparece embaixo do campo certo
const VAZIO = { nome: '', telefone: '', relacao: '', emergencia: false };

// Grava também na agenda de contatos do celular. Devolve true se conseguiu.
// Só nome e telefone: a relação (filha, médica...) fica no Amparo.
async function salvarNoCelular({ nome, telefone }) {
  try {
    const { status } = await requestPermissionsAsync();
    if (status !== 'granted') return false;
    const [primeiro, ...resto] = nome.split(/\s+/);
    await Contact.create({
      givenName: primeiro,
      familyName: resto.join(' ') || undefined,
      phones: [{ label: 'mobile', number: `+55${telefone}` }],
    });
    return true;
  } catch {
    return false;
  }
}

function Formulario({ navigation, aoSalvar }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  const telefoneRef = useRef(null);
  const relacaoRef = useRef(null);

  const form = useFormularioCadastro({
    inicial: VAZIO,
    validar: validarContato,
    montar: montarContato,
    onCadastrar: async (pacote) => {
      const resultado = await api.criarContato(pacote); // o Amparo primeiro: é ele que a tela Contatos mostra
      if (resultado.ok) {
        if (!(await salvarNoCelular(pacote))) {
          Alert.alert(
            'Contato salvo no Amparo',
            'Não foi possível salvar também nos contatos do celular. Para isso, permita o acesso aos contatos nas configurações.'
          );
        }
        aoSalvar();
        navigation.goBack();
      }
      return resultado;
    },
  });
  const { dados, erros, mudar } = form;

  return (
    <KeyboardAvoidingView style={estilos.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: insets.top + 12, paddingBottom: alturaBarra + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.cabecalho}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={[estilosMedicamentos.botaoCircular, { marginBottom: 0 }]}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <Ionicons name="chevron-back" size={22} color={COR.texto} />
          </Pressable>
          <View>
            <Text style={estilos.passo}>CONTATOS DE APOIO</Text>
            <Text style={estilos.titulo}>Novo contato</Text>
          </View>
        </View>

        <CampoTexto
          rotulo="Nome"
          icone="person-outline"
          valor={dados.nome}
          aoMudar={(t) => mudar('nome', t)}
          erro={erros.nome}
          placeholder="Ex.: Ana"
          autoCapitalize="words"
          maxLength={100}
          returnKeyType="next"
          onSubmitEditing={() => telefoneRef.current?.focus()}
        />

        <CampoTexto
          ref={telefoneRef}
          rotulo="Telefone"
          icone="call-outline"
          valor={dados.telefone}
          aoMudar={(t) => mudar('telefone', formatarTelefone(t))}
          erro={erros.telefone}
          placeholder="(42) 99999-8888"
          keyboardType="phone-pad"
          maxLength={15}
          returnKeyType="next"
          onSubmitEditing={() => relacaoRef.current?.focus()}
        />

        <CampoTexto
          ref={relacaoRef}
          rotulo="Quem é"
          opcional
          icone="heart-outline"
          valor={dados.relacao}
          aoMudar={(t) => mudar('relacao', t)}
          erro={erros.relacao}
          placeholder="Ex.: Filha, Médica, Vizinha"
          autoCapitalize="sentences"
          maxLength={50}
          returnKeyType="done"
          onSubmitEditing={form.cadastrar}
        />

        {/* Só um contato é o de emergência: marcar este desmarca o anterior */}
        <View style={estilosCadastro.linhaSwitch}>
          <View style={estilosCadastro.linhaSwitchTextos}>
            <Text style={estilosCadastro.linhaSwitchTitulo}>Contato de emergência</Text>
            <Text style={estilosCadastro.linhaSwitchDica}>
              Recebe o aviso quando você tocar em "Só avisar minha família".
            </Text>
          </View>
          <Switch
            value={dados.emergencia}
            onValueChange={(v) => mudar('emergencia', v)}
            accessibilityLabel="Contato de emergência"
            trackColor={{ false: '#D5D9E6', true: COR.marinho }}
            thumbColor={COR.branco}
          />
        </View>

        {form.erroGeral ? (
          <Text accessibilityLiveRegion="polite" style={estilos.erroGeral}>
            {form.erroGeral}
          </Text>
        ) : null}
        <Pressable
          onPress={form.cadastrar}
          disabled={form.enviando}
          accessibilityRole="button"
          accessibilityState={{ busy: form.enviando, disabled: form.enviando }}
          style={[estilos.botaoSalvar, form.enviando && estilos.botaoDesativado]}
        >
          <Text style={estilos.textoSalvar}>{form.enviando ? 'Salvando...' : 'Salvar contato'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Trocar a `key` depois de salvar limpa o formulário para o próximo contato
export default function NovoContato({ navigation }) {
  const [versao, setVersao] = useState(0);
  return <Formulario key={versao} navigation={navigation} aoSalvar={() => setVersao((v) => v + 1)} />;
}
