"""Tira fotos das telas do app no emulador (GitHub Actions) para revisão visual.

Toca nos elementos pelo texto ou pela descrição de acessibilidade (uiautomator), então não depende
de coordenadas. Cada foto sai no log em base64 entre marcadores e também como arquivo em telas/.
Uso: python3 tools/telas.py <pacote>
"""
import base64, re, subprocess, sys, time, pathlib, xml.etree.ElementTree as ET

PKG = sys.argv[1]
OUT = pathlib.Path('telas'); OUT.mkdir(exist_ok=True)

def adb(*args, check=False):
    return subprocess.run(['adb', *args], capture_output=True, text=True, check=check).stdout

def shot(name):
    time.sleep(1.5)
    nodes()  # fecha aviso do sistema, se houver
    png = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    (OUT / f'{name}.png').write_bytes(png)
    print(f'==TELA {name} {len(png)}==')
    print(base64.b64encode(png).decode())
    print(f'==FIM {name}==', flush=True)

def raw_nodes():
    adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
    xml = adb('shell', 'cat', '/sdcard/ui.xml')
    try:
        return list(ET.fromstring(xml).iter('node'))
    except ET.ParseError:
        return []

def nodes():
    found = raw_nodes()
    # O emulador do CI às vezes mostra "Pixel Launcher isn't responding": toca em "Wait".
    if any("isn't responding" in (n.get('text') or '') for n in found):
        for n in found:
            if (n.get('text') or '') in ('Wait', 'Aguardar'):
                x1, y1, x2, y2 = map(int, re.findall(r'\d+', n.get('bounds')))
                adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
                time.sleep(1)
                return raw_nodes()
    return found

def tap(text, contains=True, wait=10):
    end = time.time() + wait
    while time.time() < end:
        for n in nodes():
            label = (n.get('text') or '') + ' ' + (n.get('content-desc') or '')
            if (text in label) if contains else (label.strip() == text):
                x1, y1, x2, y2 = map(int, re.findall(r'\d+', n.get('bounds')))
                if y1 < 50 or y2 > 1485:  # meio escondido atrás das barras: procura outro
                    continue
                adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
                return True
        time.sleep(1)
    print(f'!! não achei "{text}"', flush=True)
    return False

def wait_text(text, wait=25):
    end = time.time() + wait
    while time.time() < end:
        if any(text in ((n.get('text') or '') + (n.get('content-desc') or '')) for n in nodes()):
            return True
        time.sleep(1)
    print(f'!! não apareceu "{text}"', flush=True)
    # O app saiu da frente? Mostra o motivo (falha, ANR ou morto pelo sistema).
    log = adb('logcat', '-d', '-b', 'main,system,crash', '-v', 'time')
    wanted = ('AndroidRuntime', 'ANR in', 'am_crash', 'Force finishing', 'has died', 'Killing')
    print('\n'.join([l for l in log.splitlines() if any(w in l for w in wanted) and (PKG in l or 'AndroidRuntime' in l)][-60:]), flush=True)
    return False

def start(clear=False):
    adb('shell', 'am', 'force-stop', PKG)
    if clear:
        adb('shell', 'pm', 'clear', PKG)
    adb('shell', 'am', 'start', '-W', '-n', f'{PKG}/com.muretta.app.MainActivity')
    time.sleep(3)

def swipe_up(times=1):
    for _ in range(times):
        adb('shell', 'input', 'swipe', '360', '1300', '360', '400', '350')
        time.sleep(0.8)

def tap_rolando(text, times=6):
    """Rola a tela até achar o texto e toca nele."""
    for _ in range(times):
        if any(text in ((n.get('text') or '') + (n.get('content-desc') or '')) for n in nodes()) and tap(text, wait=2):
            return True
        swipe_up(1)
    return tap(text, wait=2)

def net(on):
    for svc in ('wifi', 'data'):
        adb('shell', 'svc', svc, 'enable' if on else 'disable')
    time.sleep(4)

adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')
nodes()

# Tempo de abertura (fria), para acompanhar a evolução.
adb('shell', 'am', 'force-stop', PKG)
print(adb('shell', 'am', 'start', '-W', '-n', f'{PKG}/com.muretta.app.MainActivity'), flush=True)

start(clear=True)
# Abertura do primeiro uso (aparece uma vez só).
if wait_text('Agora não'):
    shot('00-abertura')
    adb('shell', 'input', 'tap', '360', '700')
    time.sleep(1)
    shot('00b-abertura-2')
    tap('Agora não')
if not wait_text('Categorias'):
    start()  # emulador recém-ligado: tenta mais uma vez
    wait_text('Categorias')
time.sleep(4)
shot('01-inicio')
swipe_up(2)
shot('02-inicio-lojas')
if tap_rolando(' min · Entrega'):
    time.sleep(5)
    shot('03-loja')
    swipe_up(2)
    shot('04-loja-rolada')
    adb('shell', 'input', 'swipe', '360', '400', '360', '1300', '350')
    adb('shell', 'input', 'swipe', '360', '400', '360', '1300', '350')
    time.sleep(1)
    tap('Elétrica', contains=False)
    time.sleep(4)
    shot('04b-loja-filtro')
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
start()
tap('Ferramentas')
time.sleep(5)
shot('05-categoria')
if tap(' por '):
    time.sleep(3)
    shot('05b-produto')
    swipe_up(1)
    shot('05b2-produto-rolado')
    tap('Aumentar')
    tap('Adicionar')
    time.sleep(1)
    shot('05c-produto-adicionado')
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
swipe_up(1)
shot('05d-inicio-vitrines')
adb('shell', 'input', 'swipe', '360', '400', '360', '1300', '350')
start()
tap('Todas as categorias')
time.sleep(1)
shot('06-todas-categorias')
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
tap('Carrinho')
shot('07-carrinho')
tap('Busca', contains=False)
shot('07b-busca')
tap('O que falta na obra')
adb('shell', 'input', 'text', 'veda')
time.sleep(5)
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
shot('07c-busca-resultados')
tap('Início', contains=False)
tap('Sua conta')
shot('08-conta')

# Entrar com a conta de teste (admin / 123456) e voltar para a Conta.
if tap('Entrar ou criar conta'):
    time.sleep(1)
    shot('08b-entrar')
    tap('Continuar com e-mail ou celular')
    time.sleep(1)
    adb('shell', 'input', 'text', 'admin')
    shot('08c-contato')
    tap('Continuar', contains=False)
    time.sleep(2)
    adb('shell', 'input', 'text', '123456')
    shot('08d-senha')
    tap('Entrar', contains=False)
    time.sleep(5)
    shot('08e-conta-logada')
    tap('Seus dados')
    time.sleep(1)
    shot('08f-seus-dados')
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
    time.sleep(1)
    tap('Aparência', contains=False)
    shot('08g-aparencia')
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
    # Pedidos da conta de teste: só olha, não faz pedido nem envia relato.
    tap('Pedidos', contains=False)
    time.sleep(4)
    shot('08g2-pedidos')
    if tap('Pedido em ', wait=3):
        time.sleep(4)
        shot('08g3-pedido')
        if tap_rolando('Reportar problema', 3):
            time.sleep(2)
            shot('08g4-reportar')
    start()
    tap('Sua conta')
    time.sleep(1)
    swipe_up(1)
    tap('Sair da conta')
    tap('Sair', contains=False)
    time.sleep(2)
    # Cadastro até a tela do código (não confirma: não cria conta no servidor).
    if tap('Entrar ou criar conta'):
        tap('Continuar com e-mail ou celular')
        time.sleep(1)
        adb('shell', 'input', 'text', f'teste.ci.{int(time.time())}@example.com')
        tap('Continuar', contains=False)
        time.sleep(5)
        shot('08h-cadastro-codigo')
        adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
        adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')

# Endereço pelo CEP (fica só no aparelho: sem conta, nada vai para o servidor).
start()
if tap('Informe seu endereço', wait=3) or tap('Trocar endereço'):
    time.sleep(2)
    shot('08i-enderecos-vazio')
    tap('Adicionar endereço')
    time.sleep(1)
    adb('shell', 'input', 'text', '01310100')
    time.sleep(6)
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')  # fecha o teclado
    time.sleep(4)
    shot('08j-endereco-detalhes')
    tap('Número', contains=False)
    adb('shell', 'input', 'text', '1000')
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
    swipe_up(2)
    shot('08k-endereco-detalhes-rolado')
    tap('Salvar endereço')
    time.sleep(6)
    shot('08l-inicio-com-endereco')

# Checkout sem conta (não faz pedido de verdade) e Pedidos.
start()
tap('Carrinho', contains=False)
if tap('Finalizar pedido'):
    time.sleep(2)
    shot('08m-checkout-sem-conta')
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
tap('Pedidos', contains=False)
shot('08n-pedidos-sem-conta')

# Sem internet: abre com o que foi salvo; depois sem nada salvo.
net(False)
start()
time.sleep(3)
shot('09-offline-com-cache')
start(clear=True)
tap('Agora não')
time.sleep(6)
shot('10-offline-sem-cache')
swipe_up(1)
shot('10b-offline-sem-cache-rolada')
net(True)
time.sleep(8)
shot('11-internet-voltou')

# Modo escuro.
adb('shell', 'cmd', 'uimode', 'night', 'yes')
start()
time.sleep(5)
shot('12-escuro-inicio')
if tap_rolando(' min · Entrega'):
    time.sleep(5)
    shot('13-escuro-loja')
start()
tap('Ferramentas')
time.sleep(4)
if tap(' por '):
    time.sleep(3)
    shot('13b-escuro-produto')
    tap('Adicionar')
    time.sleep(1)
start()
tap('Carrinho', contains=False)
time.sleep(2)
shot('13c-escuro-carrinho')
tap('Busca', contains=False)
time.sleep(1)
shot('13d-escuro-busca')
adb('shell', 'cmd', 'uimode', 'night', 'no')

# Acessibilidade: maior fonte do Android, texto em negrito e contraste alto.
adb('shell', 'settings', 'put', 'system', 'font_scale', '2.0')
adb('shell', 'settings', 'put', 'secure', 'font_weight_adjustment', '300')
adb('shell', 'settings', 'put', 'secure', 'high_text_contrast_enabled', '1')
adb('shell', 'settings', 'put', 'secure', 'contrast_level', '1.0')
time.sleep(3)
start()
wait_text('Categorias')
time.sleep(4)
shot('14-fonte-maxima-inicio')
swipe_up(2)
shot('14b-fonte-maxima-vitrines')
start()
if tap_rolando('Todas as categorias') or tap('Ferramentas'):
    time.sleep(2)
    shot('14c-fonte-maxima-categorias')
    if tap('Ferramentas'):
        time.sleep(5)
        shot('14d-fonte-maxima-categoria')
        if tap(' por '):
            time.sleep(3)
            shot('14e-fonte-maxima-produto')
            tap('Adicionar')
start()
tap('Carrinho', contains=False)
time.sleep(2)
shot('14f-fonte-maxima-carrinho')
tap('Início', contains=False)
tap('Sua conta')
time.sleep(1)
shot('14g-fonte-maxima-conta')
adb('shell', 'settings', 'put', 'system', 'font_scale', '1.3')
time.sleep(3)
start()
time.sleep(4)
shot('15-fonte-grande-inicio')
adb('shell', 'settings', 'put', 'system', 'font_scale', '1.0')
adb('shell', 'settings', 'put', 'secure', 'font_weight_adjustment', '0')
adb('shell', 'settings', 'put', 'secure', 'high_text_contrast_enabled', '0')
adb('shell', 'settings', 'put', 'secure', 'contrast_level', '0.0')

# Erros do app no log (falhas e avisos do StrictMode não existem no release; só falhas).
print(adb('logcat', '-d', '-s', 'AndroidRuntime:E'), flush=True)
