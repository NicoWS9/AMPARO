import { useState } from 'react';
import { View, Text, Pressable, Alert, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { estilos, COR } from '../../styles/usuario/emergenciaStyles';
import { estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import { ligarParaSamu } from '../../utils/emergenciaConfig';
import { abrirConversa } from '../../utils/abrirConversa';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';

function horaAtual() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const primeiroNome = (nome) => (nome ?? '').trim().split(/\s+/)[0];

// Texto que vai pronto no WhatsApp do contato
const mensagemDeAjuda = (nome, hora) =>
  `Aviso do app Amparo: ${nome || 'seu familiar'} pode estar precisando de ajuda (${hora}). ` +
  'Por favor, ligue ou vá até lá assim que puder.';

export default function Emergencia({ navigation }) {
  const insets = useSafeAreaInsets();
  const { usuario } = useAuth();
  const [aviso, setAviso] = useState(null); // { contato, mensagem }: abre a confirmação
  const [buscando, setBuscando] = useState(false);

  const voltar = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
  };

  const pedirAjuda = () => {
    const hora = horaAtual();
    // Grava o pedido de ajuda no servidor: aparece no painel do familiar.
    // Sem "await" de propósito: a ligação nunca pode esperar pela internet.
    api.registrarEmergencia('samu');
    // TODO: enviar a localização
    // Abre direto o app Telefone do aparelho, com o número já digitado.
    ligarParaSamu();
    // A tela "Ajuda pedida" fica pronta para quando a pessoa voltar da ligação.
    navigation.navigate('AjudaEnviada', { hora });
  };

  // 1º passo: acha o contato de emergência (ou o primeiro da lista) e abre a confirmação
  const soAvisarFamilia = async () => {
    if (buscando) return;
    setBuscando(true);
    const resposta = await api.listarContatos();
    setBuscando(false);
    if (!resposta.ok) {
      Alert.alert('Não foi possível avisar', `${resposta.erro}\n\nSe for urgente, ligue para o SAMU 192.`);
      return;
    }
    const contato = resposta.contatos.find((c) => c.emergencia) ?? resposta.contatos[0];
    if (!contato) {
      Alert.alert('Nenhum contato cadastrado', 'Cadastre alguém da família para poder avisar.', [
        { text: 'Agora não', style: 'cancel' },
        { text: 'Cadastrar contato', onPress: () => navigation.navigate('NovoContato') },
      ]);
      return;
    }
    setAviso({ contato, mensagem: mensagemDeAjuda(primeiroNome(usuario?.nome), horaAtual()) });
  };

  // 2º passo, só depois do "Sim": abre o WhatsApp com a mensagem pronta
  const confirmarAviso = () => {
    const { contato, mensagem } = aviso;
    setAviso(null);
    api.registrarEmergencia('familia'); // também aparece no painel do familiar
    abrirConversa(contato.telefone, mensagem);
  };

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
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
        <Text style={estilos.rotulo}>EMERGÊNCIA</Text>
      </View>

      {/* Tela inteira, tudo centralizado */}
      <View style={estilos.centro}>
        <Text style={estilos.titulo}>Precisa de ajuda?</Text>
        <Text style={estilos.subtitulo}>Toque no botão. Você ainda poderá cancelar.</Text>

        <View style={estilos.areaBotao}>
          <View style={estilos.anelExterno} />
          <View style={estilos.anelMedio} />
          <Pressable
            onPress={pedirAjuda}
            style={estilos.botaoAjuda}
            accessibilityRole="button"
            accessibilityLabel="Pedir ajuda ao SAMU 192 e avisar a família"
          >
            <Ionicons name="call" size={24} color={COR.branco} />
            <Text style={estilos.textoBotaoAjuda}>Pedir ajuda</Text>
            <Text style={estilos.subtextoBotaoAjuda}>SAMU 192{'\n'}e sua família</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={soAvisarFamilia}
          style={estilos.botaoContorno}
          accessibilityRole="button"
          accessibilityLabel="Só avisar minha família"
        >
          <Ionicons name="people-outline" size={20} color={COR.vermelho} />
          <Text style={estilos.textoContorno}>{buscando ? 'Um momento...' : 'Só avisar minha família'}</Text>
        </Pressable>
      </View>

      {/* Confirmação antes de enviar: diz para quem vai e mostra a mensagem.
          Usa a mesma janela grande da exclusão de remédio (letra e botões grandes). */}
      <Modal visible={!!aviso} transparent animationType="fade" onRequestClose={() => setAviso(null)}>
        <View style={estilosMedicamentos.fundoModal}>
          <View style={estilosMedicamentos.modal} accessibilityViewIsModal>
            <View style={estilosMedicamentos.modalIcone}>
              <Ionicons name="logo-whatsapp" size={28} color={COR.vermelho} />
            </View>
            <Text style={estilosMedicamentos.modalTitulo} accessibilityRole="header">
              Avisar {primeiroNome(aviso?.contato.nome)}?
            </Text>
            <Text style={estilosMedicamentos.modalTexto}>
              Vamos abrir o WhatsApp com esta mensagem pronta. Depois, é só tocar em enviar.
            </Text>
            <View style={estilos.previa}>
              <Text style={estilos.textoPrevia}>{aviso?.mensagem}</Text>
            </View>
            <Pressable
              onPress={confirmarAviso}
              style={({ pressed }) => [estilosMedicamentos.botaoExcluirConfirmar, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Text style={estilosMedicamentos.textoExcluirConfirmar}>
                Sim, avisar {primeiroNome(aviso?.contato.nome)}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setAviso(null)}
              style={({ pressed }) => [estilosMedicamentos.botaoManter, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Text style={estilosMedicamentos.textoManter}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}