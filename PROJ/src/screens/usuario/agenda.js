import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useAlturaBarra } from '../../components/BarraInferior';
import { useMedicamentos } from '../../contexts/medicamentosContext';
import { api } from '../../services/api';
import { corMedicamentos as COR, estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import { estilosAgenda as estilos } from '../../styles/usuario/agendaStyles';
import { isoDoDia } from '../../utils/formularios';

// Índice = getDay() (0 = domingo)
const CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const NOMES = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

// Segunda a domingo da semana de `hoje`
function semanaDe(hoje) {
  const segunda = hoje.getDate() - ((hoje.getDay() + 6) % 7); // domingo conta como fim da semana
  return Array.from({ length: 7 }, (_, i) => new Date(hoje.getFullYear(), hoje.getMonth(), segunda + i));
}

// Remédios do dia + compromissos do dia, em ordem de horário.
// Hoje: os remédios vêm do contexto, que sabe o que já foi tomado. Outros dias: da agenda.
function itensDoDia(agenda, dia, ehHoje, remediosDeHoje, proximoId) {
  const remedios = ehHoje
    ? remediosDeHoje.map((m) => ({
        chave: `h${m.id}`,
        remedio: true,
        hora: m.hora,
        titulo: m.nome,
        detalhe: m.dose,
        tomado: m.tomado,
        pulado: m.pulado,
        proximo: m.id === proximoId,
      }))
    : agenda.medicamentos
        .map((m, i) => ({ ...m, chave: `r${i}` }))
        // vale nesse dia da semana, e o dia está entre o cadastro e o fim do tratamento
        .filter((m) => m.dias === null || m.dias.includes(dia.getDay()))
        .filter((m) => isoDoDia(dia) >= m.inicio && (m.fim === null || isoDoDia(dia) <= m.fim))
        .map((m) => ({ chave: m.chave, remedio: true, hora: m.hora, titulo: m.nome, detalhe: m.dose }));

  const compromissos = agenda.compromissos
    .filter((c) => c.data === isoDoDia(dia))
    .map((c) => ({ chave: `c${c.id}`, remedio: false, hora: c.hora, titulo: c.titulo, detalhe: c.local }));

  return [...remedios, ...compromissos].sort((a, b) => a.hora.localeCompare(b.hora));
}

function Item({ item }) {
  return (
    <View style={[estilos.item, item.proximo && estilos.itemProximo]}>
      <Text style={estilos.hora}>{item.hora}</Text>
      <View style={estilos.icone}>
        {item.remedio ? (
          <MaterialCommunityIcons name="pill" size={18} color={COR.marinho} />
        ) : (
          <Ionicons name="add" size={20} color={COR.marinho} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={estilos.itemTitulo}>{item.titulo}</Text>
        {item.detalhe ? <Text style={estilos.itemDetalhe}>{item.detalhe}</Text> : null}
      </View>
      {item.tomado ? (
        <View style={[estilos.selo, estilos.seloTomado]}>
          <Ionicons name="checkmark" size={12} color={COR.marinho} />
          <Text style={estilos.seloTexto}>Tomado</Text>
        </View>
      ) : item.pulado ? (
        <View style={[estilos.selo, estilos.seloPulado]}>
          <Text style={[estilos.seloTexto, estilos.seloTextoPulado]}>Pulado</Text>
        </View>
      ) : item.proximo ? (
        <View style={[estilos.selo, estilos.seloProximo]}>
          <Text style={estilos.seloTexto}>Próximo</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function Agenda({ navigation }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  const { medicamentos: remediosDeHoje, proximo } = useMedicamentos();

  const [agenda, setAgenda] = useState(null); // { hoje, medicamentos, compromissos }
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [escolhido, setEscolhido] = useState(null); // índice 0 (seg) a 6 (dom); null = hoje

  const carregar = useCallback(async () => {
    const hoje = new Date(); // o "hoje" é o do celular da pessoa
    setCarregando(true);
    setErro(null);
    const resposta = await api.buscarAgenda(isoDoDia(semanaDe(hoje)[0]));
    if (resposta.ok) {
      setAgenda({ hoje, medicamentos: resposta.medicamentos, compromissos: resposta.compromissos });
    } else {
      setErro(resposta.erro);
    }
    setCarregando(false);
  }, []);

  // Recarrega sempre que a tela aparece: ao voltar de "Novo compromisso", já mostra o item novo
  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  const hoje = agenda?.hoje ?? new Date();
  const dias = semanaDe(hoje);
  const indiceHoje = (hoje.getDay() + 6) % 7;
  const indice = escolhido ?? indiceHoje;
  const dia = dias[indice];
  const itens = agenda
    ? itensDoDia(agenda, dia, indice === indiceHoje, remediosDeHoje, proximo?.id)
    : [];

  return (
    <View style={[estilosMedicamentos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView
        contentContainerStyle={[estilosMedicamentos.conteudo, { paddingBottom: alturaBarra + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={estilosMedicamentos.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={estilosMedicamentos.data}>
              {MESES[hoje.getMonth()].toUpperCase()} DE {hoje.getFullYear()}
            </Text>
            <Text style={estilosMedicamentos.titulo}>Agenda</Text>
          </View>
          {/* Não está no desenho, mas é o único jeito de marcar uma consulta */}
          <Pressable
            onPress={() => navigation.navigate('NovoCompromisso')}
            style={[estilosMedicamentos.botaoCircular, estilosMedicamentos.botaoAdicionar]}
            accessibilityRole="button"
            accessibilityLabel="Adicionar compromisso"
          >
            <Ionicons name="add" size={26} color={COR.branco} />
          </Pressable>
        </View>

        {/* Segunda a domingo */}
        <View style={estilos.semana}>
          {dias.map((d, i) => {
            const ativo = i === indice;
            return (
              <Pressable
                key={i}
                onPress={() => setEscolhido(i)}
                style={[estilos.dia, ativo && estilos.diaEscolhido]}
                accessibilityRole="button"
                accessibilityLabel={`${NOMES[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`}
                accessibilityState={{ selected: ativo }}
              >
                <Text style={[estilos.diaNome, ativo && estilos.diaTextoEscolhido]}>{CURTOS[d.getDay()]}</Text>
                <Text style={[estilos.diaNumero, ativo && estilos.diaTextoEscolhido]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={estilos.tituloDia}>
          {NOMES[dia.getDay()]}, {dia.getDate()} de {MESES[dia.getMonth()]}
        </Text>

        {/* Carregando (só na primeira vez) / erro / vazio / lista */}
        {carregando && !agenda ? (
          <ActivityIndicator size="large" color={COR.marinho} style={{ marginTop: 24 }} />
        ) : erro ? (
          <View style={estilosMedicamentos.aviso}>
            <Text style={estilosMedicamentos.avisoTitulo}>Não foi possível carregar</Text>
            <Text style={estilosMedicamentos.avisoTexto}>{erro}</Text>
            <Pressable onPress={carregar} style={estilosMedicamentos.botaoTentar} accessibilityRole="button">
              <Text style={estilosMedicamentos.textoTentar}>Tentar de novo</Text>
            </Pressable>
          </View>
        ) : itens.length === 0 ? (
          <View style={estilosMedicamentos.aviso}>
            <Text style={estilosMedicamentos.avisoTitulo}>Nada marcado</Text>
            <Text style={estilosMedicamentos.avisoTexto}>Toque no + para adicionar uma consulta.</Text>
          </View>
        ) : (
          itens.map((item) => <Item key={item.chave} item={item} />)
        )}
      </ScrollView>
    </View>
  );
}
