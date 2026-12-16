# Chave de testes

`teste.jks` assina os APKs de teste (GitHub Actions e builds locais) para que cada build novo
instale por cima do anterior no celular e no emulador, sem precisar desinstalar.

A senha é pública (`zereboco-teste`). **Não use esta chave na Play Store.** Para publicar,
gere uma chave própria e guarde fora do repositório (segredos do GitHub).
