import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAlturaBarra } from '../../components/BarraInferior';
import { api } from '../../services/api';
import { cores } from '../../styles/tema';
import { coresSituacao } from '../../styles/familia/painelFamiliaStyles';
import { estilosHistorico as estilos, coresGrafico } from '../../styles/familia/historicoFamiliaStyles';

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const SEMANA_MINUSCULA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const primeiroNome = (nome) => (nome ?? '').trim().split(/\s+/)[0];

// 'AAAA-MM-DD' -> 'Hoje' | 'Ontem' | 'sáb, 05/12'
function quando(data, hoje) {
  if (data === hoje) return 'Hoje';
  const [a, m, d] = data.split('-').map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d));
  const [ha, hm, hd] = hoje.split('-').map(Number);
  if (Date.UTC(ha, hm - 1, hd) - dia.getTime() === 86400000) return 'Ontem';
  return `${SEMANA_MINUSCULA[dia.getUTCDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

// Cor de cada dose no gráfico: tomou / não tomou / ainda vai
function corDaDose(situacao) {
  if (situacao === 'tomado') return coresGrafico.tomado;
  if (situacao === 'pendente') return coresGrafico.pendente;
  return coresGrafico.naoTomado; // esquecido, pulado ou atrasado
}

// Como mostrar cada item de "Precisa de atenção"
function descreverEvento(e, hoje) {
  const momento = `${quando(e.data, hoje)}, ${e.hora}`;
  switch (e.tipo) {
    case 'emergencia_samu':
      return {
        icone: 'call',
        cor: coresSituacao.atrasado,
        titulo: 'Emergência: ligou para o SAMU',
        sub: `${momento} · ${e.ligacaoConfirmada ? 'ligação confirmada' : 'ligação não confirmada'}`,
      };
    case 'emergencia_familia':
      return { icone: 'logo-whatsapp', cor: coresSituacao.atrasado, titulo: 'Emergência: avisou a família', sub: momento };
    case 'atrasado':
      return { icone: 'time', cor: coresSituacao.atrasado, titulo: `${e.nome} está atrasado`, sub: momento };
    case 'pulado':
      return { icone: 'play-skip-forward', cor: coresSituacao.pulado, titulo: `Pulou ${e.nome}`, sub: momento };
    default: // esquecido
      return { icone: 'alert-circle', cor: coresSituacao.pendente, titulo: `Esqueceu ${e.nome}`, sub: momento };
  }
}

// Gráfico: uma coluna por dia, um quadradinho por dose (de baixo para cima, na ordem do horário)
function Grafico({ dias, hoje }) {
  return (
    <View style={estilos.grafico}>
      {dias.map((dia) => {
        const eHoje = dia.data === hoje;
        const tomadas = dia.doses.filter((d) => d.situacao === 'tomado').length;
        return (
          <View
            key={dia.data}
            style={estilos.coluna}
            accessible
            accessibilityLabel={`${eHoje ? 'Hoje' : SEMANA[dia.semana]}: ${tomadas} de ${dia.doses.length} doses tomadas`}
          >
            <View style={estilos.quadrados}>
              {dia.doses.length === 0 ? (
                <View style={estilos.semDoses} />
              ) : (
                [...dia.doses].reverse().map((dose, i) => (
                  <View key={i} style={[estilos.quadrado, { backgroundColor: corDaDose(dose.situacao) }]} />
                ))
              )}
            </View>
            <Text style={[estilos.diaRotulo, eHoje && estilos.diaHoje]}>{eHoje ? 'Hoje' : SEMANA[dia.semana]}</Text>
          </View>
        );
      })}
    </View>
  );
}

function ItemLegenda({ cor, texto }) {
  return (
    <View style={estilos.legendaItem}>
      <View style={[estilos.legendaCor, { backgroundColor: cor }]} />
      <Text style={estilos.legendaTexto}>{texto}</Text>
    </View>
  );
}

// Aba "Histórico" do familiar: últimos 7 dias da pessoa acompanhada.
//   1) gráfico das doses de cada dia
//   2) quantas vezes cada remédio foi tomado (o que mais falha primeiro)
//   3) "Precisa de atenção": emergências e doses esquecidas, atrasadas ou puladas
// (de propósito não lista cada dose tomada: o que deu certo não precisa de atenção)
export default function HistoricoFamilia() {
  const alturaBarra = useAlturaBarra();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    const resposta = await api.historicoFamilia();
    if (resposta.ok) {
      setDados(resposta);
      setErro('');
    } else {
      setErro(resposta.erro);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  const puxarParaAtualizar = async () => {
    setAtualizando(true);
    await carregar();
    setAtualizando(false);
  };

  const nome = primeiroNome(dados?.dono.nome);

  return (
    <SafeAreaView style={estilos.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={[estilos.conteudo, { paddingBottom: alturaBarra + 24 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={puxarParaAtualizar} tintColor={cores.azulMarinho} />
        }
      >
        <View style={estilos.etiqueta}>
          <Text style={estilos.etiquetaTexto}>Modo família</Text>
        </View>
        <Text style={estilos.titulo} accessibilityRole="header">
          {nome ? `Histórico de ${nome}` : 'Histórico'}
        </Text>

        {!dados ? (
          <View style={estilos.aviso}>
            {erro ? (
              <>
                <Text style={estilos.avisoTexto}>{erro}</Text>
                <Pressable onPress={carregar} style={estilos.botaoTentar} accessibilityRole="button">
                  <Text style={estilos.botaoTentarTexto}>Tentar de novo</Text>
                </Pressable>
              </>
            ) : (
              <ActivityIndicator size="large" color={cores.azulMarinho} />
            )}
          </View>
        ) : (
          <Conteudo dados={dados} nome={nome} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Conteudo({ dados, nome }) {
  const { dias, hoje, resumo, porRemedio, atencao } = dados;

  return (
    <>
      {/* 1) Os 7 dias */}
      <View style={estilos.cartao}>
        <Text style={estilos.numero}>
          {resumo.total === 0 ? 'Sem doses ainda' : `${resumo.tomadas} de ${resumo.total} doses`}
        </Text>
        <Text style={estilos.numeroLegenda}>
          {resumo.total === 0 ? 'nos últimos 6 dias completos' : 'tomadas nos últimos 6 dias completos'}
        </Text>
        <Grafico dias={dias} hoje={hoje} />
        <View style={estilos.legenda}>
          <ItemLegenda cor={coresGrafico.tomado} texto="Tomou" />
          <ItemLegenda cor={coresGrafico.naoTomado} texto="Não tomou" />
          <ItemLegenda cor={coresGrafico.pendente} texto="Ainda vai" />
        </View>
      </View>

      {/* 2) Por remédio */}
      {porRemedio.length > 0 && (
        <>
          <Text style={estilos.secaoTitulo}>Por remédio</Text>
          <Text style={estilos.secaoSub}>Nos últimos 6 dias completos</Text>
          <View style={estilos.cartao}>
            {porRemedio.map((r) => {
              const parte = r.total === 0 ? 0 : r.tomadas / r.total;
              const cor = parte === 1 ? coresGrafico.tomado : parte >= 0.7 ? cores.ouro : cores.emergencia;
              return (
                <View
                  key={r.nome}
                  style={estilos.remedioLinha}
                  accessible
                  accessibilityLabel={`${r.nome}: tomou ${r.tomadas} de ${r.total}`}
                >
                  <View style={estilos.remedioTopo}>
                    <Text style={estilos.remedioNome}>{r.nome}</Text>
                    <Text style={estilos.remedioConta}>
                      {r.tomadas} de {r.total}
                    </Text>
                  </View>
                  <View style={estilos.barra}>
                    <View style={[estilos.barraCheia, { width: `${parte * 100}%`, backgroundColor: cor }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}

      {/* 3) Precisa de atenção */}
      <Text style={estilos.secaoTitulo}>Precisa de atenção</Text>
      {atencao.length === 0 ? (
        <View style={estilos.evento}>
          <View style={[estilos.eventoIcone, { backgroundColor: coresSituacao.tomado.fundo }]}>
            <Ionicons name="checkmark-circle" size={22} color={coresSituacao.tomado.texto} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.eventoTitulo}>Tudo certo nos últimos 7 dias</Text>
            <Text style={estilos.eventoSub}>{nome} não esqueceu nem pulou nenhuma dose.</Text>
          </View>
        </View>
      ) : (
        atencao.map((e, i) => {
          const { icone, cor, titulo, sub } = descreverEvento(e, hoje);
          return (
            <View key={i} style={estilos.evento} accessible accessibilityLabel={`${titulo}. ${sub}`}>
              <View style={[estilos.eventoIcone, { backgroundColor: cor.fundo }]}>
                <Ionicons name={icone} size={20} color={cor.texto} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.eventoTitulo}>{titulo}</Text>
                <Text style={estilos.eventoSub}>{sub}</Text>
              </View>
            </View>
          );
        })
      )}
    </>
  );
}
