import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useAlturaBarra } from '../../components/BarraInferior';
import { api } from '../../services/api';
import { cores } from '../../styles/tema';
import { estilosRemediosFamilia as estilos } from '../../styles/familia/remediosFamiliaStyles';

const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const primeiroNome = (nome) => (nome ?? '').trim().split(/\s+/)[0];

// 'Todos os dias · uso contínuo'  |  'Seg, Qua · até 20/12'
function quandoToma({ dias, dataFim }) {
  const quais = dias === null ? 'Todos os dias' : dias.map((d) => NOMES_DIAS[d]).join(', ');
  const ate = dataFim ? `até ${dataFim.slice(8, 10)}/${dataFim.slice(5, 7)}` : 'uso contínuo';
  return `${quais} · ${ate}`;
}

function CartaoRemedio({ remedio, onPress }) {
  const horarios = remedio.horarios.join(', ');
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [estilos.cartao, pressed && estilos.pressionado]}
      accessibilityRole="button"
      accessibilityLabel={`${remedio.nome}, ${horarios}, ${remedio.dose}. Toque para editar.`}
    >
      <View style={estilos.icone}>
        <MaterialCommunityIcons name="pill" size={24} color={cores.lilasEscuro} />
      </View>
      <View style={estilos.textos}>
        <Text style={estilos.nome}>{remedio.nome}</Text>
        <Text style={estilos.detalhe}>
          {horarios} · {remedio.dose}
        </Text>
        <Text style={estilos.detalhe}>{quandoToma(remedio)}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={cores.azulTinta} />
    </Pressable>
  );
}

// Aba "Remédios" do familiar: todos os remédios da pessoa acompanhada.
// Tocar num remédio abre a edição; "Adicionar remédio" abre o cadastro.
// As duas usam a MESMA tela de cadastro do idoso (NovoMedicamento).
export default function RemediosFamilia({ navigation }) {
  const alturaBarra = useAlturaBarra();
  const [dados, setDados] = useState(null); // { dono, medicamentos }
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    const resposta = await api.listarTodosMedicamentos();
    if (resposta.ok) {
      setDados(resposta);
      setErro('');
    } else {
      setErro(resposta.erro);
    }
  }, []);

  // Recarrega sempre que a tela aparece (ex.: ao voltar de um cadastro ou edição)
  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  const nome = primeiroNome(dados?.dono.nome);

  // medicamentoId: null no "Adicionar" é de propósito. As telas da barra guardam o último
  // parâmetro recebido; sem isso, depois de editar um remédio o "Adicionar" abriria a edição.
  const abrirCadastro = (medicamentoId = null) =>
    navigation.navigate('NovoMedicamento', { medicamentoId, donoNome: nome });

  return (
    <SafeAreaView style={estilos.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={[estilos.conteudo, { paddingBottom: alturaBarra + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.etiqueta}>
          <Text style={estilos.etiquetaTexto}>Modo família</Text>
        </View>
        <Text style={estilos.titulo} accessibilityRole="header">
          {nome ? `Remédios de ${nome}` : 'Remédios'}
        </Text>
        <Text style={estilos.subtitulo}>
          Quando você muda algo aqui, aparece no celular {nome ? `de ${nome}` : 'da pessoa'}.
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
          <>
            {dados.medicamentos.length === 0 && (
              <View style={estilos.aviso}>
                <Text style={estilos.avisoTexto}>{nome} ainda não tem remédios cadastrados.</Text>
              </View>
            )}
            {dados.medicamentos.map((remedio) => (
              <CartaoRemedio key={remedio.id} remedio={remedio} onPress={() => abrirCadastro(remedio.id)} />
            ))}

            <Pressable
              onPress={() => abrirCadastro()}
              style={({ pressed }) => [estilos.adicionar, pressed && estilos.pressionado]}
              accessibilityRole="button"
            >
              <Ionicons name="add" size={22} color={cores.azulMarinho} />
              <Text style={estilos.adicionarTexto}>Adicionar remédio</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
