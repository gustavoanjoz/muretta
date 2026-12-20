import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// A interface usa os componentes do Lime, que entram assim que o ambiente liberar o design.how.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <p>Portal da loja em construção.</p>
  </StrictMode>,
);
