import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useAlturaBarra } from '../../components/BarraInferior';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { ligar } from '../../utils/abrirConversa';
import { HUMORES } from '../../utils/humores';
import { cores } from '../../styles/tema';
import { TONS } from '../../styles/usuario/humorStyles';
import { estilosPainel, coresSituacao } from '../../styles/familia/painelFamiliaStyles';

// De quanto em quanto tempo o painel se atualiza sozinho enquanto está aberto
// (para o familiar ver um pedido de ajuda sem precisar puxar a tela)
const SEGUNDOS_ATUALIZAR = 30;

const SITUACOES = {
  tomado: { rotulo: 'Tomado', icone: 'checkmark' },
  atrasado: { rotulo: 'Atrasado', icone: 'alert-circle-outline' },
  pendente: { rotulo: 'Pendente', icone: 'time-outline' },
  pulado: { rotulo: 'Pulou', icone: 'play-skip-forward-outline' },
};

const primeiroNome = (nome) => (nome ?? '').trim().split(/\s+/)[0];

// Texto embaixo do nome do remédio, conforme a situação
function detalheDaDose(dose) {
  if (dose.situacao === 'tomado') return `Tomou às ${dose.tomadoAs}`;
  if (dose.situacao === 'pulado') return 'Pulou esta dose';
  if (dose.situacao === 'atrasado') return 'Ainda não tomou';
  return `Previsto para ${dose.hora}`;
}

// Selo colorido: Tomado / Atrasado / Pendente / Pulou
function Selo({ situacao }) {
  const { rotulo, icone } = SITUACOES[situacao];
  const cor = coresSituacao[situacao];
  return (
    <View style={[estilosPainel.selo, { backgroundColor: cor.fundo }]}>
      <Ionicons name={icone} size={13} color={cor.texto} />
      <Text style={[estilosPainel.seloTexto, { color: cor.texto }]}>{rotulo}</Text>
    </View>
  );
}

function LinhaDose({ dose }) {
  const atrasada = dose.situacao === 'atrasado';
  const detalhe = detalheDaDose(dose);
  return (
    <View
      style={[estilosPainel.dose, atrasada && estilosPainel.doseAtrasada]}
      accessible
      accessibilityLabel={`${dose.hora}, ${dose.nome}, ${SITUACOES[dose.situacao].rotulo}. ${detalhe}`}
    >
      <Text style={estilosPainel.doseHora}>{dose.hora}</Text>
      <View style={estilosPainel.doseDivisoria} />
      <View style={estilosPainel.doseTextos}>
        <Text style={estilosPainel.doseNome}>{dose.nome}</Text>
        <Text style={[estilosPainel.doseDetalhe, atrasada && estilosPainel.doseDetalheAtrasado]}>
          {dose.dose} · {detalhe}
        </Text>
      </View>
      <Selo situacao={dose.situacao} />
    </View>
  );
}

// O que a pessoa respondeu em "Como você está hoje?" (humor = { valor, hora } ou null)
function CartaoHumor({ humor, nome }) {
  const opcao = HUMORES.find((h) => h.id === humor?.valor);
  const precisaAjuda = opcao?.id === 'preciso_ajuda';
  const tom = TONS[opcao?.tom];
  const titulo = opcao ? opcao.frase : 'Ainda não respondeu hoje';
  const convite = precisaAjuda || opcao?.id === 'nao_estou_bem' ? ` · Ligue para ${nome}` : '';
  const subtitulo = opcao ? `Respondeu às ${humor.hora}${convite}` : `Quando ${nome} responder, aparece aqui.`;
  return (
    <View
      style={[estilosPainel.emergenciaCard, precisaAjuda && estilosPainel.emergenciaAlerta]}
      accessible
      accessibilityLabel={`${titulo}. ${subtitulo}`}
    >
      <View style={[estilosPainel.emergenciaIcone, { backgroundColor: tom?.fundo ?? coresSituacao.pulado.fundo }]}>
        <MaterialCommunityIcons
          name={opcao?.icone ?? 'help'}
          size={26}
          color={tom?.icone ?? coresSituacao.pulado.texto}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={estilosPainel.emergenciaTitulo}>{titulo}</Text>
        <Text style={estilosPainel.emergenciaSubtitulo}>{subtitulo}</Text>
      </View>
    </View>
  );
}

// Um pedido de ajuda do dia
function CartaoEmergencia({ emergencia, nome }) {
  const samu = emergencia.tipo === 'samu';
  const titulo = samu
    ? `Pediu ajuda ao SAMU às ${emergencia.hora}`
    : `Pediu para avisar a família às ${emergencia.hora}`;
  const subtitulo = samu
    ? emergencia.ligacaoConfirmadaAs
      ? `${nome} confirmou a ligação às ${emergencia.ligacaoConfirmadaAs}.`
      : `A ligação ainda não foi confirmada. Tente falar com ${nome}.`
    : 'Abriu o WhatsApp para mandar mensagem a um contato.';
  return (
    <View style={[estilosPainel.emergenciaCard, estilosPainel.emergenciaAlerta]} accessible accessibilityLabel={`${titulo}. ${subtitulo}`}>
      <View style={[estilosPainel.emergenciaIcone, estilosPainel.emergenciaIconeAlerta]}>
        <Ionicons name={samu ? 'medkit' : 'logo-whatsapp'} size={22} color={cores.emergencia} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={estilosPainel.emergenciaTitulo}>{titulo}</Text>
        <Text style={estilosPainel.emergenciaSubtitulo}>{subtitulo}</Text>
      </View>
    </View>
  );
}

// Tela inicial de quem entra com o perfil "familia".
// Os dados vêm do servidor (GET /familia/painel): a pessoa vinculada a este familiar,
// os remédios dela de hoje e os pedidos de ajuda de hoje.
// Botões: "Ligar" abre o telefone; "Enviar lembrete" cutuca a pessoa (notificação no celular dela).
export default function PainelFamilia() {
  const alturaBarra = useAlturaBarra();
  const { usuario } = useAuth();
  const nome = primeiroNome(usuario?.nome);

  const [painel, setPainel] = useState(null); // resposta do servidor
  const [erro, setErro] = useState('');
  const [atualizando, setAtualizando] = useState(false); // "puxar para atualizar"

  const carregar = useCallback(async () => {
    const resposta = await api.painelFamilia();
    if (resposta.ok) {
      setPainel(resposta);
      setErro('');
    } else {
      setErro(resposta.erro);
    }
  }, []);

  // Carrega ao abrir a tela e depois a cada 30 s, só enquanto ela estiver aberta
  useFocusEffect(
    useCallback(() => {
      carregar();
      const relogio = setInterval(carregar, SEGUNDOS_ATUALIZAR * 1000);
      return () => clearInterval(relogio);
    }, [carregar])
  );

  const puxarParaAtualizar = async () => {
    setAtualizando(true);
    await carregar();
    setAtualizando(false);
  };

  return (
    <SafeAreaView style={estilosPainel.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={[estilosPainel.conteudo, { paddingBottom: alturaBarra + 24 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={puxarParaAtualizar} tintColor={cores.azulMarinho} />
        }
      >
        {/* Cabeçalho */}
        <View style={estilosPainel.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={estilosPainel.modo}>MODO FAMÍLIA</Text>
            <Text style={estilosPainel.saudacao} accessibilityRole="header">
              {nome ? `Olá, ${nome}` : 'Olá!'}
            </Text>
          </View>
          <Pressable style={estilosPainel.botaoTopo} accessibilityRole="button" accessibilityLabel="Avisos">
            <Ionicons name="notifications-outline" size={22} color={cores.azulTinta} />
          </Pressable>
        </View>

        {!painel ? (
          // Primeira carga: carregando ou erro
          <View style={estilosPainel.aviso}>
            {erro ? (
              <>
                <Ionicons name="cloud-offline-outline" size={32} color={cores.textoSuave} />
                <Text style={estilosPainel.avisoTexto}>{erro}</Text>
                <Pressable onPress={carregar} style={estilosPainel.botaoTentar} accessibilityRole="button">
                  <Text style={estilosPainel.botaoTentarTexto}>Tentar de novo</Text>
                </Pressable>
              </>
            ) : (
              <ActivityIndicator size="large" color={cores.azulMarinho} />
            )}
          </View>
        ) : (
          <Conteudo painel={painel} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// O painel em si (só aparece depois que os dados chegaram)
function Conteudo({ painel }) {
  const { acompanhado, doses, emergencias, humor, atualizadoAs } = painel;
  const nomePessoa = primeiroNome(acompanhado.nome);
  const total = doses.length;
  const tomados = doses.filter((d) => d.situacao === 'tomado').length;

  // "Enviar lembrete": 'parado' | 'enviando' | 'enviado' (mostra "Enviado ✓" por alguns segundos)
  const [lembrete, setLembrete] = useState('parado');
  const enviarLembrete = async () => {
    if (lembrete !== 'parado') return;
    setLembrete('enviando');
    const resposta = await api.enviarLembrete();
    if (!resposta.ok) {
      setLembrete('parado');
      Alert.alert('Lembrete não enviado', resposta.erro);
      return;
    }
    setLembrete('enviado');
    setTimeout(() => setLembrete('parado'), 4000);
  };

  return (
    <>
      {/* Pessoa acompanhada */}
      <View style={estilosPainel.heroCard}>
        <View style={[estilosPainel.circulo, { width: 220, height: 220, right: -70, top: -90 }]} />
        <View style={[estilosPainel.circulo, { width: 150, height: 150, right: -35, top: -55 }]} />

        <View style={estilosPainel.pessoa}>
          <View style={estilosPainel.avatar}>
            <Text style={estilosPainel.avatarTexto}>{nomePessoa[0]}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilosPainel.pessoaNome}>{nomePessoa}</Text>
            <Text style={estilosPainel.pessoaAtualizado}>Atualizado às {atualizadoAs}</Text>
          </View>
        </View>

        <View style={estilosPainel.resumo}>
          <Text style={estilosPainel.resumoTexto}>
            Remédios de hoje:{' '}
            <Text style={estilosPainel.resumoDestaque}>
              {total === 0 ? 'nenhum' : `${tomados} de ${total} tomados`}
            </Text>
          </Text>
          {total > 0 && (
            <View style={estilosPainel.progresso}>
              {doses.map((d, i) => (
                <View key={d.id} style={[estilosPainel.segmento, i < tomados && estilosPainel.segmentoAtivo]} />
              ))}
            </View>
          )}
        </View>

        <View style={estilosPainel.botoes}>
          <Pressable
            onPress={() => ligar(acompanhado.telefone)}
            style={({ pressed }) => [estilosPainel.botaoLigar, pressed && estilosPainel.pressionado]}
            accessibilityRole="button"
            accessibilityLabel={`Ligar para ${nomePessoa}`}
          >
            <Ionicons name="call" size={20} color={cores.azulTinta} />
            <Text style={estilosPainel.botaoLigarTexto}>Ligar</Text>
          </Pressable>
          <Pressable
            onPress={enviarLembrete}
            disabled={lembrete !== 'parado'}
            style={({ pressed }) => [estilosPainel.botaoLembrete, pressed && estilosPainel.pressionado]}
            accessibilityRole="button"
            accessibilityLabel={`Enviar lembrete para ${nomePessoa}`}
            accessibilityState={{ busy: lembrete === 'enviando' }}
          >
            {lembrete === 'enviando' ? (
              <ActivityIndicator color={cores.branco} />
            ) : (
              <>
                <Ionicons
                  name={lembrete === 'enviado' ? 'checkmark-circle' : 'notifications-outline'}
                  size={20}
                  color={lembrete === 'enviado' ? cores.ouro : cores.branco}
                />
                <Text style={estilosPainel.botaoLembreteTexto}>
                  {lembrete === 'enviado' ? 'Lembrete enviado' : 'Enviar lembrete'}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {/* Humor do dia */}
      <Text style={estilosPainel.secaoTitulo}>Como {nomePessoa} está hoje</Text>
      <CartaoHumor humor={humor} nome={nomePessoa} />

      {/* Remédios de hoje */}
      <Text style={estilosPainel.secaoTitulo}>Remédios de hoje</Text>
      {total === 0 ? (
        <View style={estilosPainel.aviso}>
          <Text style={estilosPainel.avisoTexto}>{nomePessoa} não tem remédios para hoje.</Text>
        </View>
      ) : (
        doses.map((dose) => <LinhaDose key={dose.id} dose={dose} />)
      )}

      {/* Emergências */}
      <Text style={estilosPainel.secaoTitulo}>Emergências</Text>
      {emergencias.length === 0 ? (
        <View style={estilosPainel.emergenciaCard}>
          <View style={estilosPainel.emergenciaIcone}>
            <Ionicons name="shield-checkmark-outline" size={22} color={coresSituacao.tomado.texto} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilosPainel.emergenciaTitulo}>Nenhuma emergência hoje</Text>
            <Text style={estilosPainel.emergenciaSubtitulo}>
              Se {nomePessoa} pedir ajuda, aparece aqui.
            </Text>
          </View>
        </View>
      ) : (
        emergencias.map((e) => <CartaoEmergencia key={e.id} emergencia={e} nome={nomePessoa} />)
      )}
    </>
  );
}
