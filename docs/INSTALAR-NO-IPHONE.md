# Instalar a Muretta no iPhone pelo Windows

Tudo grátis: o GitHub compila o app num Mac dele e você instala no iPhone com o **Sideloadly** e uma Apple ID comum.

## Uma vez só (preparar o PC e o iPhone)

1. **iTunes e iCloud no Windows**: instale as versões baixadas do site da Apple (não as da Microsoft Store). O Sideloadly precisa delas para falar com o iPhone.
2. **Sideloadly**: baixe só do site oficial, [sideloadly.io](https://sideloadly.io), e instale.
3. **Modo de Desenvolvedor no iPhone** (iOS 16 ou mais novo): Ajustes > Privacidade e Segurança > Modo de Desenvolvedor > ligar. O iPhone reinicia.
   - Se a opção não aparecer, ela surge depois da primeira instalação pelo Sideloadly.

## A cada versão nova

1. **Baixe o .ipa**: no GitHub, abra a aba **Actions** do repositório, entre no build mais recente (com ✅) da branch que quer testar e, em *Artifacts*, baixe **Muretta-ipa**. Vem um .zip: extraia e fica o `Muretta-sem-assinatura.ipa`.
2. **Conecte o iPhone** no PC pelo cabo e toque em **Confiar** no iPhone.
3. **Abra o Sideloadly**: arraste o .ipa para a janela, escolha seu iPhone, digite sua Apple ID e clique em **Start**. Na primeira vez ele pede a senha da Apple ID e talvez o código de duas etapas.
4. **Libere o app no iPhone**: Ajustes > Geral > VPN e Gerenciamento de Dispositivo > toque na sua Apple ID > **Confiar**.
5. Abra o **Muretta**.

## Bom saber

- Com Apple ID grátis o app **vale 7 dias**. Depois disso ele para de abrir: é só repetir o passo 3 (os dados do app são mantidos).
- A Apple ID grátis aceita até 3 apps instalados assim ao mesmo tempo.
- Se preferir, use uma Apple ID separada só para isso.
- O .ipa fica disponível no GitHub por 14 dias; depois disso, rode o build de novo em Actions > iOS build > *Run workflow*.
- Se aparecer erro de "bundle id", ative a opção de alterar o Bundle ID nas opções avançadas do Sideloadly. O login com Google só funciona com o id `com.muretta.app`.
