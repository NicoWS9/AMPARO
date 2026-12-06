import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAlturaBarra } from '../../components/BarraInferior';
import { api } from '../../services/api';
import { cores } from '../../styles/tema';
import { corMedicamentos as COR, estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import { estilosExercicios as estilos } from '../../styles/usuario/exerciciosStyles';
import { isoDoDia } from '../../utils/formularios';

// Uma dica por dia (muda sozinha a cada dia)
const DICAS = [
  'Beba um copo de água depois de se exercitar.',
  'Use uma cadeira firme, sem rodinhas, nos exercícios sentados.',
  'Sentiu tontura ou dor? Pare e descanse. Não precisa terminar.',
  'Use roupa confortável e sapato fechado.',
  'Respire devagar durante os movimentos, sem prender o ar.',
  'Fazer um pouco todo dia vale mais do que muito de uma vez.',
  'Deixe o celular apoiado onde você consiga ver o vídeo.',
];

// Segundos do vídeo -> '6 min' (sem duração ainda: '—')
const minutos = (segundos) => (segundos ? `${Math.max(1, Math.round(segundos / 60))} min` : '—');

// Os exercícios já feitos HOJE ficam guardados no celular (amanhã começa do zero)
// (exportada: a tela Início lê a mesma chave para mostrar o progresso no card)
export const chaveDoDia = () => `@amparo:exerciciosFeitos:${isoDoDia(new Date())}`;

export default function Exercicios({ navigation }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();

  const [exercicios, setExercicios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [feitos, setFeitos] = useState([]); // ids dos exercícios que a pessoa já abriu hoje

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    const resposta = await api.listarExercicios();
    if (resposta.ok) setExercicios(resposta.exercicios);
    else setErro(resposta.erro);
    setCarregando(false);
  }, []);

  // Lê do servidor ao abrir a tela; lê do celular o que já foi feito hoje
  useFocusEffect(
    useCallback(() => {
      carregar();
      AsyncStorage.getItem(chaveDoDia())
        .then((salvo) => setFeitos(salvo ? JSON.parse(salvo) : []))
        .catch(() => {});
    }, [carregar])
  );

  // Abre o vídeo no YouTube (app ou navegador) e conta como feito hoje
  const assistir = async (exercicio) => {
    try {
      await Linking.openURL(`https://www.youtube.com/watch?v=${exercicio.youtubeId}`);
      if (feitos.includes(exercicio.id)) return;
      const novos = [...feitos, exercicio.id];
      setFeitos(novos);
      AsyncStorage.setItem(chaveDoDia(), JSON.stringify(novos)).catch(() => {});
    } catch {
      Alert.alert('Não foi possível abrir o vídeo', 'Confira a internet e tente de novo.');
    }
  };

  const totalMinutos = Math.round(exercicios.reduce((soma, e) => soma + (e.duracaoSegundos ?? 0), 0) / 60);
  const proximo = exercicios.find((e) => e.youtubeId && !feitos.includes(e.id));
  const dica = DICAS[Math.floor(Date.now() / 86400000) % DICAS.length];

  return (
    <View style={[estilosMedicamentos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView
        contentContainerStyle={[estilosMedicamentos.conteudo, { paddingBottom: alturaBarra + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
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
            <Text style={estilosMedicamentos.data}>
              HOJE{totalMinutos > 0 ? ` · ${totalMinutos} MINUTOS` : ''}
            </Text>
            <Text style={estilosMedicamentos.titulo}>Exercícios</Text>
          </View>
        </View>

        {carregando && exercicios.length === 0 ? (
          <ActivityIndicator size="large" color={COR.marinho} style={{ marginTop: 24 }} />
        ) : erro ? (
          <View style={estilosMedicamentos.aviso}>
            <Text style={estilosMedicamentos.avisoTitulo}>Não foi possível carregar</Text>
            <Text style={estilosMedicamentos.avisoTexto}>{erro}</Text>
            <Pressable onPress={carregar} style={estilosMedicamentos.botaoTentar} accessibilityRole="button">
              <Text style={estilosMedicamentos.textoTentar}>Tentar de novo</Text>
            </Pressable>
          </View>
        ) : exercicios.length === 0 ? (
          <View style={estilosMedicamentos.aviso}>
            <Text style={estilosMedicamentos.avisoTitulo}>Nenhum exercício por enquanto</Text>
          </View>
        ) : (
          <>
            {/* Topo azul: convite + um tracinho por exercício (amarelo = feito hoje) */}
            <View style={estilos.hero}>
              <Text style={estilos.heroTitulo}>Vamos nos mexer um pouco?</Text>
              <Text style={estilos.heroTexto}>
                {exercicios.length} {exercicios.length === 1 ? 'atividade fácil' : 'atividades fáceis'}, feitas
                sentada ou em pé.
              </Text>
              <View
                style={estilos.progresso}
                accessible
                accessibilityLabel={`${feitos.length} de ${exercicios.length} feitos hoje`}
              >
                {exercicios.map((e) => (
                  <View key={e.id} style={[estilos.segmento, feitos.includes(e.id) && estilos.segmentoFeito]} />
                ))}
              </View>
            </View>

            {exercicios.map((e) => {
              const ehProximo = proximo?.id === e.id;
              const feito = feitos.includes(e.id);
              return (
                <Pressable
                  key={e.id}
                  onPress={() => assistir(e)}
                  disabled={!e.youtubeId}
                  style={[estilos.cartao, ehProximo && estilos.cartaoProximo]}
                  accessibilityRole="button"
                  accessibilityLabel={`${e.titulo}, ${minutos(e.duracaoSegundos)}, ${e.nivel}${feito ? ', feito hoje' : ''}. Abrir vídeo`}
                >
                  <View style={estilos.icone}>
                    <MaterialCommunityIcons name={e.icone} size={22} color={COR.marinho} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.nome}>{e.titulo}</Text>
                    <Text style={estilos.detalhe}>
                      {minutos(e.duracaoSegundos)} · {e.nivel}
                      {feito ? ' · feito hoje' : ''}
                    </Text>
                    {e.canal ? <Text style={estilos.canal}>Vídeo de {e.canal}</Text> : null}
                  </View>
                  <View
                    style={[
                      estilos.play,
                      ehProximo && estilos.playCheio,
                      !e.youtubeId && estilos.playDesativado,
                    ]}
                  >
                    <Ionicons
                      name={feito ? 'checkmark' : 'play'}
                      size={22}
                      color={ehProximo ? COR.branco : COR.marinho}
                    />
                  </View>
                </Pressable>
              );
            })}
          </>
        )}

        {/* Dica do dia */}
        <View style={estilos.dica}>
          <View style={estilos.dicaIcone}>
            <Ionicons name="water-outline" size={20} color={cores.ouroEscuro} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.dicaTitulo}>Dica do dia</Text>
            <Text style={estilos.dicaTexto}>{dica}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
