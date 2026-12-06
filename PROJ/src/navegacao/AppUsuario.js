import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import BarraInferior from '../components/BarraInferior';
import AlarmeRemedio from '../components/alarmeRemedio';
import LembretesFamilia from '../components/lembretesFamilia';
import { MedicamentosProvider } from '../contexts/medicamentosContext';

import Inicio from '../screens/usuario/Inicio';
import Agenda from '../screens/usuario/agenda';
import Medicamentos from '../screens/usuario/medicamentos';
import NovoMedicamento from '../screens/usuario/novoMedicamento';
import NovoCompromisso from '../screens/usuario/novoCompromisso';
import Exercicios from '../screens/usuario/exercicios';
import Emergencia from '../screens/usuario/emergencia';
import Contatos from '../screens/usuario/contatos';
import AjudaEnviada from '../screens/usuario/ajudaEnviada';
import NovoContato from '../screens/usuario/novoContato';
import HumorDoDia from '../screens/usuario/humorDoDia';
import FichaMedica from '../screens/usuario/fichaMedica';
import Perfil from '../screens/perfil';

const Tab = createBottomTabNavigator();

// Telas que aparecem na barra
const TELAS_PRINCIPAIS = [
  { nome: 'Início', componente: Inicio },
  { nome: 'Agenda', componente: Agenda },
  { nome: 'Perfil', componente: Perfil },
];

// Referências estáveis: não são recriadas a cada render
const OPCOES_NAVEGADOR = { headerShown: false };
const renderBarra = (props) => <BarraInferior {...props} />;

// Tudo o que o USUÁRIO (o idoso) vê depois de logar
export default function AppUsuario() {
  return (
    <MedicamentosProvider>
      <NavigationContainer>
        <Tab.Navigator backBehavior="history" tabBar={renderBarra} screenOptions={OPCOES_NAVEGADOR}>
          {TELAS_PRINCIPAIS.map(({ nome, componente }) => (
            <Tab.Screen key={nome} name={nome} component={componente} />
          ))}
          {/* Telas internas: cada uma desenha o próprio cabeçalho com o botão de voltar */}
          <Tab.Screen name="Medicamentos" component={Medicamentos} />
          <Tab.Screen name="Exercicios" component={Exercicios} />
          <Tab.Screen name="Contatos" component={Contatos} />
          <Tab.Screen name="NovoContato" component={NovoContato} />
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
      {/* "Fulano te cutucou": busca os lembretes da família e mostra notificação */}
      <LembretesFamilia />
    </MedicamentosProvider>
  );
}
