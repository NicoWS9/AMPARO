import { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAlturaBarra } from '../../components/BarraInferior';
import { useMedicamentos } from '../../contexts/medicamentosContext';
import { cores } from '../../styles/tema';
import { corMedicamentos as COR, estilosMedicamentos as estilos } from '../../styles/usuario/medicamentosStyles';

const MESES = [
  'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
  'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO',
];

// ---------- Anel de progresso (só com Views, sem biblioteca extra) ----------
function AnelProgresso({ progresso, tamanho = 56, espessura = 6, children }) {
  const p = Math.max(0, Math.min(1, progresso));
  const metade = tamanho / 2;

  const circuloBase = {
    position: 'absolute',
    width: tamanho,
    height: tamanho,
    borderRadius: metade,
    borderWidth: espessura,
    borderColor: 'transparent',
    borderTopColor: COR.progresso,
    borderRightColor: COR.progresso,
  };

  const giroDireita = Math.min(p, 0.5) * 360 - 135;
  const giroEsquerda = Math.max(p, 0.5) * 360 - 135;

  return (
    <View style={{ width: tamanho, height: tamanho, alignItems: 'center', justifyContent: 'center' }}>
      {/* trilho */}
      <View
        style={{
          position: 'absolute',
          width: tamanho,
          height: tamanho,
          borderRadius: metade,
          borderWidth: espessura,
          borderColor: COR.trilho,
        }}
      />
      {p > 0 && (
        <>
          {/* metade direita */}
          <View style={{ position: 'absolute', left: metade, width: metade, height: tamanho, overflow: 'hidden' }}>
            <View style={[circuloBase, { left: -metade, transform: [{ rotate: `${giroDireita}deg` }] }]} />
          </View>
          {/* metade esquerda */}
          <View style={{ position: 'absolute', left: 0, width: metade, height: tamanho, overflow: 'hidden' }}>
            <View style={[circuloBase, { left: 0, transform: [{ rotate: `${giroEsquerda}deg` }] }]} />
          </View>
        </>
      )}
      {children}
    </View>
  );
}

// Quanto tempo o "Desfazer" fica na tela. Longo de propósito: idosos leem e reagem com mais calma.
const TEMPO_DESFAZER_MS = 15000;

// ---------- Confirmação de exclusão ----------
// Janela própria (e não o Alert do sistema) para ter letra e botões grandes.
// Diz o nome do remédio e o que acontece, e os botões dizem a ação ("Sim, excluir" / "Não, manter"),
// em vez de um "OK" que não explica nada. A opção segura vem por último, fácil de achar.
function ConfirmarExclusao({ alvo, horarios, aoConfirmar, aoCancelar }) {
  return (
    <Modal visible={!!alvo} transparent animationType="fade" onRequestClose={aoCancelar}>
      <View style={estilos.fundoModal}>
        <View style={estilos.modal} accessibilityViewIsModal>
          <View style={estilos.modalIcone}>
            <Ionicons name="trash-outline" size={28} color={cores.emergencia} />
          </View>
          <Text style={estilos.modalTitulo} accessibilityRole="header">
            Excluir {alvo?.nome}?
          </Text>
          <Text style={estilos.modalTexto}>
            O Amparo vai parar de lembrar este remédio
            {horarios.length > 1 ? ` em todos os horários (${horarios.join(', ')})` : ''}.
          </Text>
          <Pressable
            onPress={aoConfirmar}
            style={({ pressed }) => [estilos.botaoExcluirConfirmar, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`Sim, excluir ${alvo?.nome}`}
          >
            <Text style={estilos.textoExcluirConfirmar}>Sim, excluir remédio</Text>
          </Pressable>
          <Pressable
            onPress={aoCancelar}
            style={({ pressed }) => [estilos.botaoManter, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Text style={estilos.textoManter}>Não, manter</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ---------- Tela ----------
export default function Medicamentos({ navigation }) {
  const insets = useSafeAreaInsets();
  // A lista vem do contexto: é a mesma da tela Início.
  const { medicamentos, total, tomados, proximo, carregando, erro, recarregar, marcarTomado, excluir, restaurar } =
    useMedicamentos();
  const alturaBarra = useAlturaBarra();

  const [alvo, setAlvo] = useState(null); // a linha do remédio que a pessoa quer excluir (abre a confirmação)
  const [excluido, setExcluido] = useState(null); // { medicamentoId, nome }: mostra o "Desfazer"

  // O aviso com "Desfazer" some sozinho depois de um tempo
  useEffect(() => {
    if (!excluido) return undefined;
    const relogio = setTimeout(() => setExcluido(null), TEMPO_DESFAZER_MS);
    return () => clearTimeout(relogio);
  }, [excluido]);

  const confirmarExclusao = async () => {
    const { medicamentoId, nome } = alvo;
    setAlvo(null);
    if (await excluir(medicamentoId)) setExcluido({ medicamentoId, nome });
  };

  const desfazer = () => {
    restaurar(excluido.medicamentoId);
    setExcluido(null);
  };

  const hoje = new Date();
  const dataTexto = `HOJE · ${hoje.getDate()} DE ${MESES[hoje.getMonth()]}`;

  const voltar = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
  };

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView
        contentContainerStyle={[estilos.conteudo, { paddingBottom: alturaBarra + 96 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={estilos.cabecalho}>
          <View style={{ flex: 1 }}>
            <Pressable
              onPress={voltar}
              style={estilos.botaoCircular}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <Ionicons name="chevron-back" size={22} color={COR.texto} />
            </Pressable>
            <Text style={estilos.data}>{dataTexto}</Text>
            <Text style={estilos.titulo}>Meus{'\n'}medicamentos</Text>
          </View>

          <Pressable
            onPress={() => navigation.navigate('NovoMedicamento')}
            style={[estilos.botaoCircular, estilos.botaoAdicionar]}
            accessibilityRole="button"
            accessibilityLabel="Adicionar medicamento"
          >
            <Ionicons name="add" size={26} color={COR.branco} />
          </Pressable>
        </View>

        {/* Carregando / erro / vazio / lista */}
        {carregando ? (
          <ActivityIndicator size="large" color={COR.marinho} style={{ marginTop: 24 }} />
        ) : erro ? (
          <View style={estilos.aviso}>
            <Text style={estilos.avisoTitulo}>Não foi possível carregar</Text>
            <Text style={estilos.avisoTexto}>{erro}</Text>
            <Pressable onPress={recarregar} style={estilos.botaoTentar} accessibilityRole="button">
              <Text style={estilos.textoTentar}>Tentar de novo</Text>
            </Pressable>
          </View>
        ) : total === 0 ? (
          <View style={estilos.aviso}>
            <Text style={estilos.avisoTitulo}>Nenhum medicamento cadastrado</Text>
            <Text style={estilos.avisoTexto}>Quando houver remédios para hoje, eles aparecem aqui.</Text>
          </View>
        ) : (
          <>
            {/* Resumo */}
            <View style={estilos.resumo}>
              <AnelProgresso progresso={total ? tomados / total : 0}>
                <Text style={estilos.resumoFracao}>
                  {tomados}/{total}
                </Text>
              </AnelProgresso>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={estilos.resumoTitulo}>
                  {tomados} de {total} tomados
                </Text>
                <Text style={estilos.resumoSub}>
                  {proximo ? `Próximo: ${proximo.nome} às ${proximo.hora}` : 'Tudo certo por hoje!'}
                </Text>
              </View>
            </View>

            {/* Lista */}
            {medicamentos.map((med) => {
              const ehProximo = proximo && proximo.id === med.id;
              return (
                <View
                  key={med.id}
                  style={[
                    estilos.cartao,
                    med.tomado && estilos.cartaoTomado,
                    ehProximo && estilos.cartaoProximo,
                  ]}
                >
                  <Text style={estilos.hora}>{med.hora}</Text>

                  <View style={{ flex: 1 }}>
                    <Text style={estilos.nome}>{med.nome}</Text>
                    <Text style={estilos.dose}>{med.dose}</Text>
                    {med.pulado ? <Text style={estilos.textoPulado}>Pulado hoje</Text> : null}
                    {/* Longe do "Tomei" (que fica à direita) para não ser tocado sem querer; ícone + texto */}
                    <Pressable
                      onPress={() => setAlvo(med)}
                      hitSlop={6}
                      style={({ pressed }) => [estilos.botaoExcluir, pressed && { opacity: 0.6 }]}
                      accessibilityRole="button"
                      accessibilityLabel={`Excluir ${med.nome}`}
                    >
                      <Ionicons name="trash-outline" size={16} color={cores.emergencia} />
                      <Text style={estilos.textoExcluir}>Excluir</Text>
                    </Pressable>
                  </View>

                  {med.tomado ? (
                    <View style={[estilos.botaoAcao, estilos.botaoTomado]}>
                      <Ionicons name="checkmark" size={16} color={COR.marinho} />
                      <Text style={estilos.textoTomado}>Tomado</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => marcarTomado(med.id)}
                      style={[estilos.botaoAcao, ehProximo ? estilos.botaoTomei : estilos.botaoTomeiContorno]}
                      accessibilityRole="button"
                      accessibilityLabel={`Marcar ${med.nome} como tomado`}
                    >
                      <Text style={[estilos.textoTomei, !ehProximo && { color: COR.marinho }]}>Tomei</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Depois de excluir: avisa o que aconteceu e deixa desfazer */}
      {excluido && (
        <View style={[estilos.avisoDesfazer, { bottom: alturaBarra + 10 }]} accessibilityLiveRegion="polite">
          <Ionicons name="checkmark-circle" size={22} color={COR.branco} />
          <Text style={estilos.textoAvisoDesfazer}>{excluido.nome} excluído.</Text>
          <Pressable onPress={desfazer} style={estilos.botaoDesfazer} accessibilityRole="button">
            <Text style={estilos.textoDesfazer}>Desfazer</Text>
          </Pressable>
        </View>
      )}

      <ConfirmarExclusao
        alvo={alvo}
        horarios={alvo ? medicamentos.filter((m) => m.medicamentoId === alvo.medicamentoId).map((m) => m.hora) : []}
        aoConfirmar={confirmarExclusao}
        aoCancelar={() => setAlvo(null)}
      />
    </View>
  );
}