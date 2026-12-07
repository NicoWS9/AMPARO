import { useEffect, useState } from 'react';

// Contagem regressiva de segundos (ex.: "Enviar outro código em 45s").
export function useContagemRegressiva(inicial = 0) {
  const [segundos, setSegundos] = useState(inicial);

  useEffect(() => {
    if (segundos <= 0) return undefined;
    const relogio = setTimeout(() => setSegundos((s) => s - 1), 1000);
    return () => clearTimeout(relogio);
  }, [segundos]);

  return [segundos, setSegundos];
}
