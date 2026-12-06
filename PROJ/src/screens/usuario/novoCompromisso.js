import { useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import CampoTexto from '../../components/campoTexto';
import { useFormularioCadastro } from '../../components/formularioCadastro';
import { useAlturaBarra } from '../../components/BarraInferior';
import { api } from '../../services/api';
import { corMedicamentos as COR, estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import { estilosNovoMedicamento as estilos } from '../../styles/usuario/novoMedicamentoStyles';
import { formatarData, formatarHora, validarCompromisso, montarCompromisso } from '../../utils/formularios';

// Os nomes dos campos são iguais aos do servidor: um erro vindo dele aparece embaixo do campo certo
const VAZIO = { titulo: '', local: '', data: '', hora: '' };

function Formulario({ navigation, aoSalvar }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  const localRef = useRef(null);
  const dataRef = useRef(null);
  const horaRef = useRef(null);

  const form = useFormularioCadastro({
    inicial: VAZIO,
    validar: validarCompromisso,
    montar: montarCompromisso,
    onCadastrar: async (pacote) => {
      const resultado = await api.criarCompromisso(pacote);
      if (resultado.ok) {
        aoSalvar();
        navigation.goBack(); // a Agenda recarrega sozinha ao aparecer de novo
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
            <Text style={estilos.passo}>AGENDA</Text>
            <Text style={estilos.titulo}>Novo compromisso</Text>
          </View>
        </View>

        <CampoTexto
          rotulo="O que é?"
          icone="calendar-outline"
          valor={dados.titulo}
          aoMudar={(t) => mudar('titulo', t)}
          erro={erros.titulo}
          placeholder="Ex.: Cardiologista"
          maxLength={100}
          returnKeyType="next"
          onSubmitEditing={() => localRef.current?.focus()}
        />

        <CampoTexto
          ref={localRef}
          rotulo="Onde?"
          opcional
          icone="location-outline"
          valor={dados.local}
          aoMudar={(t) => mudar('local', t)}
          erro={erros.local}
          placeholder="Ex.: Clínica Vida"
          maxLength={100}
          returnKeyType="next"
          onSubmitEditing={() => dataRef.current?.focus()}
        />

        <CampoTexto
          ref={dataRef}
          rotulo="Dia"
          icone="today-outline"
          valor={dados.data}
          aoMudar={(t) => mudar('data', formatarData(t))}
          erro={erros.data}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
          maxLength={10}
          returnKeyType="next"
          onSubmitEditing={() => horaRef.current?.focus()}
        />

        <CampoTexto
          ref={horaRef}
          rotulo="Horário"
          icone="time-outline"
          valor={dados.hora}
          aoMudar={(t) => mudar('hora', formatarHora(t))}
          erro={erros.hora}
          placeholder="HH:MM"
          keyboardType="number-pad"
          maxLength={5}
          returnKeyType="done"
          onSubmitEditing={form.cadastrar}
        />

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
          <Text style={estilos.textoSalvar}>{form.enviando ? 'Salvando...' : 'Salvar compromisso'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Mesmo truque do Novo remédio: trocar a `key` depois de salvar limpa o formulário
export default function NovoCompromisso({ navigation }) {
  const [versao, setVersao] = useState(0);
  return <Formulario key={versao} navigation={navigation} aoSalvar={() => setVersao((v) => v + 1)} />;
}
