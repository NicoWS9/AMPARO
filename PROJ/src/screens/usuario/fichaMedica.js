import { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';

import { useAlturaBarra } from '../../components/BarraInferior';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { estilos, COR } from '../../styles/usuario/fichaMedicaStyles';

const TIPOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const FICHA_VAZIA = {
  alergias: '',
  tipoSanguineo: '',
  condicoes: '',
  plano: '',
};

export default function FichaMedica({ navigation }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  const { usuario } = useAuth();

  const [ficha, setFicha] = useState(FICHA_VAZIA);
  const [salvo, setSalvo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const temporizador = useRef(null);

  // Cada pessoa tem a sua ficha, guardada de forma protegida no celular (SecureStore)
  const chave = `ficha_medica_${usuario?.id ?? 'sem_id'}`;

  // Carrega a ficha sempre que a tela abre:
  // 1) mostra na hora a cópia guardada no celular
  // 2) depois busca no servidor (banco de dados) e atualiza a tela
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      setSalvo(false);

      SecureStore.getItemAsync(chave)
        .then((texto) => {
          if (ativo && texto) setFicha({ ...FICHA_VAZIA, ...JSON.parse(texto) });
        })
        .catch(() => {});

      api.buscarFichaMedica().then((r) => {
        if (!ativo || !r.ok || !r.ficha) return;
        const f = r.ficha;
        const temConteudo = f.alergias || f.tipoSanguineo || f.condicoes || f.plano;
        if (!temConteudo) return; // nada salvo no servidor ainda: mantém o que está no celular
        const nova = { ...FICHA_VAZIA, ...f };
        setFicha(nova);
        SecureStore.setItemAsync(chave, JSON.stringify(nova)).catch(() => {});
      });

      return () => {
        ativo = false;
        clearTimeout(temporizador.current);
      };
    }, [chave])
  );

  const mudar = (campo, valor) => {
    setSalvo(false);
    setFicha((atual) => ({ ...atual, [campo]: valor }));
  };

  const voltar = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
  };

  const salvar = async () => {
    setSalvando(true);
    // Sempre guarda uma cópia no celular, mesmo sem internet
    await SecureStore.setItemAsync(chave, JSON.stringify(ficha)).catch(() => {});

    // Salva no banco de dados
    const resposta = await api.salvarFichaMedica(ficha);
    setSalvando(false);

    if (resposta.ok) {
      setSalvo(true);
      temporizador.current = setTimeout(voltar, 800);
    } else {
      Alert.alert(
        'Não foi possível salvar no servidor',
        `${resposta.erro}\n\nSua ficha ficou guardada neste celular.`
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
        <ScrollView
          contentContainerStyle={[estilos.conteudo, { paddingBottom: alturaBarra + 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Cabeçalho */}
          <View style={estilos.cabecalho}>
            <Pressable
              onPress={voltar}
              style={estilos.botaoVoltar}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <Ionicons name="chevron-back" size={22} color={COR.texto} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={estilos.rotulo}>PARA EMERGÊNCIAS</Text>
              <Text style={estilos.titulo}>Minha ficha médica</Text>
            </View>
          </View>

          {/* Aviso */}
          <View style={estilos.aviso}>
            <Ionicons name="heart-outline" size={20} color={COR.vermelho} />
            <Text style={estilos.avisoTexto}>
              Em uma emergência, o socorro lê estas informações. Quanto mais completa, melhor.
            </Text>
          </View>

          {/* Alergias */}
          <Text style={estilos.rotuloCampo}>Alergias</Text>
          <TextInput
            style={estilos.campo}
            value={ficha.alergias}
            onChangeText={(t) => mudar('alergias', t)}
            placeholder="[Preencher]"
            placeholderTextColor="#9A9384"
            multiline
          />

          {/* Tipo sanguíneo */}
          <Text style={estilos.rotuloCampo}>Tipo sanguíneo</Text>
          <View style={estilos.grade}>
            {TIPOS.map((tipo) => {
              const ativo = ficha.tipoSanguineo === tipo;
              return (
                <View key={tipo} style={estilos.tipo}>
                  <Pressable
                    onPress={() => mudar('tipoSanguineo', ativo ? '' : tipo)}
                    style={[estilos.tipoBotao, ativo && estilos.tipoBotaoAtivo]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ativo }}
                    accessibilityLabel={`Tipo sanguíneo ${tipo}`}
                  >
                    <Text style={[estilos.tipoTexto, ativo && estilos.tipoTextoAtivo]}>{tipo}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>

          {/* Condições de saúde */}
          <Text style={estilos.rotuloCampo}>Condições de saúde</Text>
          <TextInput
            style={estilos.campo}
            value={ficha.condicoes}
            onChangeText={(t) => mudar('condicoes', t)}
            placeholder="Ex.: pressão alta"
            placeholderTextColor="#9A9384"
            multiline
          />

          {/* Plano de saúde */}
          <Text style={estilos.rotuloCampo}>Plano de saúde</Text>
          <TextInput
            style={estilos.campo}
            value={ficha.plano}
            onChangeText={(t) => mudar('plano', t)}
            placeholder="[Nome do plano]"
            placeholderTextColor="#9A9384"
          />

          <View style={{ height: 12 }} />

          {/* Salvar */}
          <Pressable
            onPress={salvar}
            disabled={salvo || salvando}
            style={({ pressed }) => [estilos.botaoSalvar, pressed && { opacity: 0.9 }]}
            accessibilityRole="button"
            accessibilityLabel="Salvar ficha médica"
          >
            {salvo && <Ionicons name="checkmark" size={20} color={COR.branco} style={{ marginRight: 6 }} />}
            <Text style={estilos.textoSalvar}>
              {salvo ? 'Ficha salva' : salvando ? 'Salvando...' : 'Salvar ficha'}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
