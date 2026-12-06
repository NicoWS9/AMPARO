import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAlturaBarra } from '../../components/BarraInferior';
import { api } from '../../services/api';
import { corMedicamentos as COR, estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import { estilosContatos as estilos, CORES_AVATAR } from '../../styles/usuario/contatosStyles';
import { ligar, abrirConversa } from '../../utils/abrirConversa';

export default function Contatos({ navigation }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();

  const [contatos, setContatos] = useState(null); // null = carregando
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setErro(null);
    const resposta = await api.listarContatos();
    if (resposta.ok) setContatos(resposta.contatos);
    else setErro(resposta.erro);
  }, []);

  // Recarrega sempre que a tela aparece: ao voltar do "Novo contato", o contato novo já está na lista
  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  return (
    <View style={[estilosMedicamentos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView
        contentContainerStyle={[estilosMedicamentos.conteudo, { paddingBottom: alturaBarra + 24 }]}
        showsVerticalScrollIndicator={false}
      >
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
            <Text style={estilosMedicamentos.data}>QUEM CUIDA DE VOCÊ</Text>
            <Text style={estilosMedicamentos.titulo}>Contatos de apoio</Text>
          </View>
        </View>

        {erro ? (
          <View style={[estilosMedicamentos.aviso, { marginBottom: 12 }]}>
            <Text style={estilosMedicamentos.avisoTitulo}>Não foi possível carregar</Text>
            <Text style={estilosMedicamentos.avisoTexto}>{erro}</Text>
            <Pressable onPress={carregar} style={estilosMedicamentos.botaoTentar} accessibilityRole="button">
              <Text style={estilosMedicamentos.textoTentar}>Tentar de novo</Text>
            </Pressable>
          </View>
        ) : contatos === null ? (
          <ActivityIndicator size="large" color={COR.marinho} style={{ marginVertical: 24 }} />
        ) : (
          contatos.map((c, i) => {
            const cor = CORES_AVATAR[i % CORES_AVATAR.length];
            return (
              <View key={c.id} style={estilos.cartao}>
                <View style={[estilos.avatar, { backgroundColor: cor.fundo }]}>
                  <Text style={[estilos.inicial, { color: cor.letra }]}>{c.nome.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.nome}>{c.nome}</Text>
                  {c.relacao ? <Text style={estilos.relacao}>{c.relacao}</Text> : null}
                  {c.emergencia ? (
                    <View style={estilos.seloEmergencia}>
                      <Ionicons name="alert-circle" size={13} color={estilos.textoEmergencia.color} />
                      <Text style={estilos.textoEmergencia}>Contato de emergência</Text>
                    </View>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => abrirConversa(c.telefone)}
                  style={({ pressed }) => [estilos.botaoMensagem, pressed && { opacity: 0.7 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Mandar mensagem para ${c.nome}`}
                >
                  <Ionicons name="chatbubble-outline" size={20} color={COR.marinho} />
                </Pressable>
                <Pressable
                  onPress={() => ligar(c.telefone)}
                  style={({ pressed }) => [estilos.botaoLigar, pressed && { opacity: 0.8 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Ligar para ${c.nome}`}
                >
                  <Ionicons name="call" size={20} color={COR.branco} />
                </Pressable>
              </View>
            );
          })
        )}

        <Pressable
          onPress={() => navigation.navigate('NovoContato')}
          style={({ pressed }) => [estilos.botaoAdicionar, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
        >
          <Ionicons name="add" size={22} color={COR.marinho} />
          <Text style={estilos.textoAdicionar}>Adicionar contato</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
