import { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { estilos, COR } from '../../styles/usuario/emergenciaStyles';
import { NUMERO_SAMU, ligarParaSamu } from '../../utils/emergenciaConfig';
import { api } from '../../services/api';

function horaAtual() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function montarPassos(confirmou, horaConfirmacao) {
  // Só o passo da ligação: muda quando a pessoa confirma que ligou
  return [
    confirmou
      ? { id: 'samu', titulo: `SAMU ${NUMERO_SAMU} chamado`, detalhe: `Ligação confirmada às ${horaConfirmacao}`, ok: true }
      : { id: 'samu', titulo: `Ligar para o SAMU ${NUMERO_SAMU}`, detalhe: 'Toque em ligar no telefone do aparelho', ok: false },
  ];
}

export default function AjudaEnviada({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const [confirmou, setConfirmou] = useState(false);
  const [horaConfirmacao, setHoraConfirmacao] = useState('');

  // Cada novo pedido de ajuda começa sem a ligação confirmada
  const pedidoId = route?.params?.hora;
  useEffect(() => {
    setConfirmou(false);
    setHoraConfirmacao('');
  }, [pedidoId]);

  const confirmarLigacao = () => {
    setHoraConfirmacao(horaAtual());
    setConfirmou(true);
    // Avisa o servidor: no painel do familiar aparece "ligação confirmada"
    api.confirmarLigacaoSamu();
  };

  const cancelar = () => {
    setConfirmou(false);
    // TODO: desfazer o pedido de ajuda no servidor
    navigation.navigate('Emergencia');
  };

  const passos = montarPassos(confirmou, horaConfirmacao);

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView contentContainerStyle={estilos.conteudo} showsVerticalScrollIndicator={false}>
        <View style={estilos.circuloConfirma}>
          <Ionicons name="checkmark" size={52} color={COR.branco} />
        </View>
        <Text style={estilos.titulo}>Ajuda solicitada</Text>
        <Text style={estilos.subtitulo}>
          Complete a ligação para o SAMU. Respire fundo, você não está sozinho(a).
        </Text>

        <View style={estilos.cartao}>
          {passos.map((p, i) => (
            <View key={p.id} style={[estilos.passo, i === passos.length - 1 && estilos.passoUltimo]}>
              <View style={[estilos.iconePasso, !p.ok && estilos.iconePassoPendente]}>
                {p.ok ? (
                  <Ionicons name="checkmark" size={16} color={COR.branco} />
                ) : (
                  <Ionicons name="time-outline" size={16} color={COR.marinho} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.passoTitulo}>{p.titulo}</Text>
                <Text style={estilos.passoDetalhe}>{p.detalhe}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Caso o telefone não tenha aberto, a pessoa pode tentar de novo */}
        {!confirmou && (
          <Pressable onPress={ligarParaSamu} accessibilityRole="button" accessibilityLabel="Abrir o telefone de novo">
            <Text style={estilos.rodape}>
              O telefone não abriu? <Text style={{ color: COR.vermelho, fontWeight: '700' }}>Toque aqui para ligar</Text>
            </Text>
          </Pressable>
        )}

        <View style={{ height: 20 }} />
        <Pressable
          onPress={confirmarLigacao}
          disabled={confirmou}
          style={[estilos.botaoPrimario, confirmou && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Liguei para o SAMU, confirmar"
        >
          <Ionicons
            name={confirmou ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={20}
            color={COR.branco}
          />
          <Text style={estilos.textoPrimario}>
            {confirmou ? 'Ligação confirmada' : 'Liguei para o SAMU'}
          </Text>
        </Pressable>

        <View style={estilos.espaco} />
        <Pressable
          onPress={cancelar}
          style={estilos.botaoContorno}
          accessibilityRole="button"
          accessibilityLabel="Não irei ligar, cancelar"
        >
          <Text style={[estilos.textoContorno, { marginLeft: 0 }]}>Não irei ligar, cancelar</Text>
        </Pressable>

        <Text style={estilos.rodape}>Ao cancelar, o pedido de ajuda é desfeito.</Text>
      </ScrollView>
    </View>
  );
}