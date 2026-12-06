import { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAlturaBarra } from '../../components/BarraInferior';
import { estilos, COR, TONS } from '../../styles/usuario/humorStyles';
import { isoDoDia } from '../../utils/formularios';

const OPCOES = [
  { id: 'muito_bem', texto: 'Muito bem', icone: 'emoticon-excited-outline', tom: 'azul' },
  { id: 'bem', texto: 'Bem', icone: 'emoticon-happy-outline', tom: 'azul' },
  { id: 'mais_ou_menos', texto: 'Mais ou menos', icone: 'emoticon-neutral-outline', tom: 'amarelo' },
  { id: 'nao_estou_bem', texto: 'Não estou bem', icone: 'emoticon-sad-outline', tom: 'amarelo' },
  { id: 'preciso_ajuda', texto: 'Preciso de ajuda', icone: 'emoticon-cry-outline', tom: 'rosa' },
];

// Guarda a resposta de hoje no próprio celular
async function salvarHumor(valor) {
  try {
    const hoje = isoDoDia(new Date()); // data do celular (toISOString viraria "amanhã" depois das 21h)
    await AsyncStorage.setItem('humorDoDia', JSON.stringify({ data: hoje, valor }));
  } catch (e) {
    // se não salvar, a tela continua funcionando
  }
  // TODO: enviar a resposta para o servidor / avisar a família (api.js)
}

export default function HumorDoDia({ navigation }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  const [selecionado, setSelecionado] = useState(null);

  // Cada vez que a tela abre, começa sem nada escolhido
  useEffect(() => {
    const sair = navigation.addListener('focus', () => setSelecionado(null));
    return sair;
  }, [navigation]);

  const voltar = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
  };

  const escolher = async (opcao) => {
    setSelecionado(opcao.id);
    await salvarHumor(opcao.id);
    // Quem precisa de ajuda vai direto para a tela de Emergência
    setTimeout(() => {
      navigation.navigate(opcao.id === 'preciso_ajuda' ? 'Emergencia' : 'Início');
    }, 350);
  };

  const pular = () => navigation.navigate('Início');

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView
        contentContainerStyle={[estilos.conteudo, { paddingBottom: alturaBarra + 40 }]}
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
            <Text style={estilos.rotulo}>CHECK-IN DO DIA</Text>
            <Text style={estilos.titulo}>Como você está hoje?</Text>
          </View>
        </View>

        <Text style={estilos.subtitulo}>
          Um toque basta. Sua família gosta de saber como você está.
        </Text>

        {/* Opções */}
        {OPCOES.map((opcao) => {
          const tom = TONS[opcao.tom];
          return (
            <Pressable
              key={opcao.id}
              onPress={() => escolher(opcao)}
              style={[estilos.opcao, selecionado === opcao.id && estilos.opcaoSelecionada]}
              accessibilityRole="button"
              accessibilityLabel={opcao.texto}
            >
              <View style={[estilos.circuloIcone, { backgroundColor: tom.fundo }]}>
                <MaterialCommunityIcons name={opcao.icone} size={26} color={tom.icone} />
              </View>
              <Text style={estilos.textoOpcao}>{opcao.texto}</Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={pular}
          style={estilos.botaoPular}
          accessibilityRole="button"
          accessibilityLabel="Pular por hoje"
        >
          <Text style={estilos.textoPular}>Pular por hoje</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
