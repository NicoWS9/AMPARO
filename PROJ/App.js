import { Pressable, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import FluxoEntrada from './src/screens/fluxoEntrada';
import BarraInferior from './src/components/BarraInferior';
import { MedicamentosProvider } from './src/contexts/medicamentosContext';
import AlarmeRemedio from './src/components/alarmeRemedio';

// IMPORTAÇÕES DAS TELAS 
import Inicio from './src/screens/Inicio';
import Agenda from './src/screens/agenda';
import Perfil from './src/screens/perfil';
import Medicamentos from './src/screens/medicamentos';
import NovoMedicamento from './src/screens/novoMedicamento';
import NovoCompromisso from './src/screens/novoCompromisso';
import Exercicios from './src/screens/exercicios';
import Emergencia from './src/screens/emergencia';
import Contatos from './src/screens/contatos';
import AjudaEnviada from './src/screens/ajudaEnviada';
import HumorDoDia from './src/screens/humorDoDia';
import FichaMedica from './src/screens/fichaMedica';

const Tab = createBottomTabNavigator();

// Telas que aparecem na barra 
const TELAS_PRINCIPAIS = [
  { nome: 'Início', componente: Inicio },
  { nome: 'Agenda', componente: Agenda },
  { nome: 'Perfil', componente: Perfil },
];

// Botao de voltar a tela anterior
const botaoVoltar = (navigation) => () => (
  <Pressable onPress={() => navigation.goBack()} style={{ marginLeft: 16 }}>
    <Ionicons name="arrow-back" size={24} color="#1F2D3D" />
  </Pressable>
);

const opcoesInterna = (titulo) => ({ navigation }) => ({
  title: titulo,
  headerShown: true,
  headerLeft: botaoVoltar(navigation),
});

// As opções são criadas uma única vez, fora do componente
const TELAS_INTERNAS = [
  { nome: 'Contatos', componente: Contatos, titulo: 'Meus Contatos' },
].map((tela) => ({ ...tela, opcoes: opcoesInterna(tela.titulo) }));

// Referências estáveis: não são recriadas a cada render
const OPCOES_NAVEGADOR = { headerShown: false };
const renderBarra = (props) => <BarraInferior {...props} />;
const ESTILO_CARREGANDO = { flex: 1 };

// Tudo o que o usuário vê DEPOIS de logar
function AppLogado() {
  return (
    <MedicamentosProvider>
    <NavigationContainer>
      <Tab.Navigator
        backBehavior="history"
        tabBar={renderBarra}
        screenOptions={OPCOES_NAVEGADOR}
      >
        {TELAS_PRINCIPAIS.map(({ nome, componente }) => (
          <Tab.Screen key={nome} name={nome} component={componente} />
        ))}
        {TELAS_INTERNAS.map(({ nome, componente, opcoes }) => (
          <Tab.Screen key={nome} name={nome} component={componente} options={opcoes} />
        ))}
        {/* Sem options: usa headerShown: false do navegador (sem barra branca) */}
        <Tab.Screen name="Medicamentos" component={Medicamentos} />
        <Tab.Screen name="Exercicios" component={Exercicios} />
        <Tab.Screen name="NovoMedicamento" component={NovoMedicamento} />
        <Tab.Screen name="NovoCompromisso" component={NovoCompromisso} />
          <Tab.Screen name="Emergencia" component={Emergencia} />
          <Tab.Screen name="AjudaEnviada" component={AjudaEnviada} />
          <Tab.Screen name="HumorDoDia" component={HumorDoDia} />
          <Tab.Screen name="FichaMedica" component={FichaMedica} />
        </Tab.Navigator>
    </NavigationContainer>
    {/* Tela "Hora do remédio": fica por cima de qualquer tela do app */}
    <AlarmeRemedio />
    </MedicamentosProvider>
  );
}

// Decide qual "lado" do app mostrar
function Rotas() {
  const { usuario, carregando } = useAuth();

  if (carregando) {
    return <ActivityIndicator style={ESTILO_CARREGANDO} size="large" color="#2B7BD6" />;
  }

  // Logado (token válido): mostra o app. Senão: telas de entrada (boas-vindas, login, cadastro).
  return usuario ? <AppLogado /> : <FluxoEntrada />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Rotas />
      </AuthProvider>
    </SafeAreaProvider>
  );
}