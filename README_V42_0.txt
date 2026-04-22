V42.0 — modularização real

Arquitetura:
- js/core.js ........ proteção global, fila de inicialização, tratamento de erro
- js/utils.js ....... utilitários globais
- js/materials.js ... núcleo de materiais
- js/ui-materials.js  renderização de Materiais e Pendências
- js/boot.js ........ boot seguro, fallback de login e dados

Objetivo:
- impedir que erro em materiais derrube o login
- impedir duplicação de função no app.js
- separar lógica por módulo
- manter compatibilidade via globals legados