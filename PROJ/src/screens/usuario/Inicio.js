import { useCallback, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAlturaBarra } from '../../components/BarraInferior';
import { useAuth } from '../../contexts/AuthContext';
import { useMedicamentos } from '../../contexts/medicamentosContext';
import { api } from '../../services/api';
import { chaveDoDia } from './exercicios';
import { cores } from '../../styles/tema';
import { estilosInicio } from '../../styles/usuario/inicioStyles';

const DIAS = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];
const MESES = [
  'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
  'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO',
];

function saudacaoDoDia(h) {
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

// Texto do card "Exercícios": quantos são, quanto tempo e quantos já foram feitos hoje
function resumoExercicios(exercicios, feitos) {
  if (exercicios === null) return 'Carregando...';
  if (exercicios === false) return 'Toque para ver'; // não deu para falar com o servidor
  if (exercicios.length === 0) return 'Nenhum exercício por enquanto';
  const n = exercicios.length;
  const feitosHoje = exercicios.filter((e) => feitos.includes(e.id)).length;
  if (feitosHoje === n) return 'Tudo feito hoje!';
  const min = Math.round(exercicios.reduce((soma, e) => soma + (e.duracaoSegundos ?? 0), 0) / 60);
  const base = `${n} ${n === 1 ? 'atividade fácil' : 'atividades fáceis'}${min > 0 ? ` (${min} min)` : ''}`;
  return feitosHoje > 0 ? `${feitosHoje} de ${n} feitas hoje` : base;
}

function LinhaCard({ icone, cor, corFundo, titulo, subtitulo, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [estilosInicio.linhaCard, pressed && estilosInicio.pressionado]}
    >
      <View style={[estilosInicio.linhaIcone, { backgroundColor: corFundo }]}>
        <Ionicons name={icone} size={26} color={cor} />
      </View>
      <View style={estilosInicio.linhaTextos}>
        <Text style={estilosInicio.linhaTitulo}>{titulo}</Text>
        <Text style={estilosInicio.linhaSubtitulo}>{subtitulo}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={cores.azulTinta} />
    </Pressable>
  );
}

function CardMeio({ icone, cor, corFundo, titulo, subtitulo, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [estilosInicio.cardMeio, pressed && estilosInicio.pressionado]}
    >
      <View style={[estilosInicio.cardMeioIcone, { backgroundColor: corFundo }]}>
        <Ionicons name={icone} size={22} color={cor} />
      </View>
      <Text style={estilosInicio.cardMeioTitulo}>{titulo}</Text>
      <Text style={estilosInicio.cardMeioSubtitulo}>{subtitulo}</Text>
    </Pressable>
  );
}

export default function Inicio({ navigation }) {
  const alturaBarra = useAlturaBarra();

  // Card "Exercícios": mesma lista da tela Exercícios + o que já foi feito hoje (guardado no celular).
  // Recarrega sempre que o Início aparece, então volta atualizado depois de fazer um exercício.
  const [exercicios, setExercicios] = useState(null); // null = carregando, false = erro
  const [exerciciosFeitos, setExerciciosFeitos] = useState([]);
  useFocusEffect(
    useCallback(() => {
      api.listarExercicios().then((r) => setExercicios(r.ok ? r.exercicios : false));
      AsyncStorage.getItem(chaveDoDia())
        .then((salvo) => setExerciciosFeitos(salvo ? JSON.parse(salvo) : []))
        .catch(() => {});
    }, [])
  );
  const agora = new Date();
  const data = `${DIAS[agora.getDay()]} · ${agora.getDate()} DE ${MESES[agora.getMonth()]}`;

  // Nome vindo do banco (usuário logado). Sem nome, mostra só a saudação.
  const { usuario } = useAuth();
  const primeiroNome = (usuario?.nome ?? '').trim().split(/\s+/)[0];
  const saudacao = primeiroNome
    ? `${saudacaoDoDia(agora.getHours())}, ${primeiroNome}`
    : saudacaoDoDia(agora.getHours());

  // Mesma lista da tela Medicamentos: marcar em uma atualiza a outra.
  const { total, tomados, proximo: dose, carregando, erro, recarregar, marcarTomado } =
    useMedicamentos();
  const semMedicamentos = !carregando && !erro && total === 0;
  const concluido = total > 0 && !dose;

  // Depois de marcar, o cartão já mostra a PRÓXIMA dose. Um toque duplo (comum)
  // marcaria essa também: por isso ignora toques até 1,5 s depois do anterior.
  const ultimoToque = useRef(0);
  const tomarDose = () => {
    if (Date.now() - ultimoToque.current < 1500) return;
    ultimoToque.current = Date.now();
    marcarTomado(dose.id);
  };

  return (
    <SafeAreaView style={estilosInicio.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={[estilosInicio.conteudo, { paddingBottom: alturaBarra + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={estilosInicio.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={estilosInicio.data}>{data}</Text>
            <Text style={estilosInicio.saudacao}>{saudacao}</Text>
          </View>
          <Pressable
            style={estilosInicio.botaoAjustes}
            onPress={() => navigation.navigate('Perfil')}
          >
            <Ionicons name="options-outline" size={22} color={cores.azulTinta} />
          </Pressable>
        </View>

        {/* Próxima dose */}
        <View style={estilosInicio.heroCard}>
          <View style={[estilosInicio.circulo, { width: 220, height: 220, right: -70, top: -90 }]} />
          <View style={[estilosInicio.circulo, { width: 150, height: 150, right: -35, top: -55 }]} />

          <View style={estilosInicio.heroTopo}>
            <View style={estilosInicio.heroRotulo}>
              <View style={estilosInicio.ponto} />
              <Text style={estilosInicio.heroRotuloTexto}>
                {carregando || erro || semMedicamentos
                  ? 'MEDICAMENTOS'
                  : concluido
                    ? 'TUDO CERTO'
                    : 'PRÓXIMA DOSE'}
              </Text>
            </View>
            {total > 0 && (
              <Text style={estilosInicio.heroContagem}>
                {tomados} de {total} tomados
              </Text>
            )}
          </View>

          {carregando ? (
            <ActivityIndicator color={cores.branco} style={{ marginVertical: 16 }} />
          ) : erro ? (
            <>
              <Text style={estilosInicio.heroNome}>Não foi possível carregar</Text>
              <Pressable onPress={recarregar} style={estilosInicio.botaoTomado}>
                <Ionicons name="refresh" size={22} color={cores.azulTinta} />
                <Text style={estilosInicio.botaoTomadoTexto}>Tentar de novo</Text>
              </Pressable>
            </>
          ) : semMedicamentos ? (
            <Text style={estilosInicio.heroNome}>Nenhum medicamento cadastrado</Text>
          ) : (
            <>
              <Text style={estilosInicio.heroNome}>
                {concluido ? 'Doses de hoje concluídas' : dose.nome}
              </Text>

              {!concluido && (
                <View style={estilosInicio.heroDetalhe}>
                  <Ionicons name="time-outline" size={16} color={cores.textoClaro} />
                  <Text style={estilosInicio.heroDetalheTexto}>
                    {dose.hora} · {dose.dose}
                  </Text>
                </View>
              )}

              <Pressable
                onPress={tomarDose}
                disabled={concluido}
                style={({ pressed }) => [
                  estilosInicio.botaoTomado,
                  concluido && { opacity: 0.5 },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="checkmark" size={22} color={cores.azulTinta} />
                <Text style={estilosInicio.botaoTomadoTexto}>Marcar como tomado</Text>
              </Pressable>

              <View style={estilosInicio.progresso}>
                {Array.from({ length: total }, (_, i) => (
                  <View
                    key={i}
                    style={[estilosInicio.segmento, i < tomados && estilosInicio.segmentoAtivo]}
                  />
                ))}
              </View>
            </>
          )}
        </View>

        {/* Como você está hoje? */}
        <LinhaCard
          icone="happy-outline"
          cor="#7B63C9"
          corFundo={cores.lilasFundo}
          titulo="Como você está hoje?"
          subtitulo="Um toque avisa sua família"
          onPress={() => navigation.navigate('HumorDoDia')}
        />

        {/* Meus medicamentos */}
        <LinhaCard
          icone="medical-outline"
          cor="#2B7BD6"
          corFundo="#DCE8F7"
          titulo="Meus medicamentos"
          subtitulo={
            carregando
              ? 'Carregando...'
              : total === 0
                ? 'Nenhum medicamento cadastrado'
                : `${total} ${total === 1 ? 'remédio' : 'remédios'} para hoje`
          }
          onPress={() => navigation.navigate('Medicamentos')}
        />

        {/* Exercícios / Apoio */}
        <View style={estilosInicio.linhaDupla}>
          <CardMeio
            icone="pulse-outline"
            cor="#B7791F"
            corFundo="#F6E3B8"
            titulo="Exercícios"
            subtitulo={resumoExercicios(exercicios, exerciciosFeitos)}
            onPress={() => navigation.navigate('Exercicios')}
          />
          <CardMeio
            icone="people-outline"
            cor="#7B63C9"
            corFundo={cores.lilasFundo}
            titulo="Apoio"
            subtitulo="Ligue para a família"
            onPress={() => navigation.navigate('Contatos')}
          />
        </View>
      </ScrollView>

      {/* Emergência fixa, logo acima da barra flutuante */}
      <Pressable
        onPress={() => navigation.navigate('Emergencia')}
        style={({ pressed }) => [
          estilosInicio.emergencia,
          { bottom: alturaBarra + 10 },
          pressed && { opacity: 0.9 },
        ]}
      >
        <View style={estilosInicio.emergenciaIcone}>
          <Ionicons name="call-outline" size={22} color={cores.branco} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={estilosInicio.emergenciaTitulo}>Emergência</Text>
          <Text style={estilosInicio.emergenciaSubtitulo}>Avisa SAMU e família</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={cores.branco} />
      </Pressable>
    </SafeAreaView>
  );
}