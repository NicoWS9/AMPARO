import { ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import FluxoEntrada from './src/screens/entrada/fluxoEntrada';
import AppUsuario from './src/navegacao/AppUsuario';
import AppFamilia from './src/navegacao/AppFamilia';
import Splash from './src/components/splash';

// Este arquivo só decide QUAL "lado" do app mostrar.
// As telas de cada lado ficam em src/navegacao:
//   AppUsuario - o idoso (Início, Agenda, Remédios, Emergência...)
//   AppFamilia - o familiar (Painel...)

const ESTILO_CARREGANDO = { flex: 1 };

function Rotas() {
  const { usuario, carregando } = useAuth();

  if (carregando) {
    return <ActivityIndicator style={ESTILO_CARREGANDO} size="large" color="#2B7BD6" />;
  }

  // Não logado: telas de entrada (boas-vindas, login, cadastro).
  if (!usuario) return <FluxoEntrada />;

  // Logado: o "perfil" vem do banco (coluna usuarios.perfil) junto com o login.
  // 'familia' vê o painel de acompanhamento; 'usuario' (o idoso) vê o app normal.
  return usuario.perfil === 'familia' ? <AppFamilia /> : <AppUsuario />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Rotas />
      </AuthProvider>
      {/* Abertura em vídeo: por cima de tudo, toda vez que o app abre */}
      <Splash />
    </SafeAreaProvider>
  );
}
