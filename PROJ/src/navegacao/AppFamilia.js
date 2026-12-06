import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import BarraInferior, { ABAS_FAMILIA } from '../components/BarraInferior';

import PainelFamilia from '../screens/familia/painelFamilia';
import RemediosFamilia from '../screens/familia/remediosFamilia';
import HistoricoFamilia from '../screens/familia/historicoFamilia';
import NovoMedicamento from '../screens/usuario/novoMedicamento'; // a mesma tela do idoso
import Perfil from '../screens/perfil';

const Tab = createBottomTabNavigator();

// Referências estáveis: não são recriadas a cada render
const OPCOES_NAVEGADOR = { headerShown: false };
const renderBarra = (props) => <BarraInferior {...props} abas={ABAS_FAMILIA} />;

// Tudo o que o FAMILIAR vê depois de logar.
// Usa a mesma barra de vidro, com as abas do familiar.
// "Conta" usa a tela de Perfil, que tem o botão de sair.
// Não carrega o MedicamentosProvider nem o alarme: os remédios do familiar não tocam no celular dele.
export default function AppFamilia() {
  return (
    <NavigationContainer>
      <Tab.Navigator backBehavior="history" tabBar={renderBarra} screenOptions={OPCOES_NAVEGADOR}>
        <Tab.Screen name="Painel" component={PainelFamilia} />
        <Tab.Screen name="RemediosFamilia" component={RemediosFamilia} />
        <Tab.Screen name="Historico" component={HistoricoFamilia} />
        <Tab.Screen name="Conta" component={Perfil} />
        {/* Tela interna: cadastro e edição de remédio (abre pela aba Remédios) */}
        <Tab.Screen name="NovoMedicamento" component={NovoMedicamento} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
