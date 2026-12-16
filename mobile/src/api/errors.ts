/** Mensagens em português para os códigos de erro da API (os mesmos do app SwiftUI). */
const messages: Record<string, string> = {
  invalid_code: 'Código incorreto.',
  invalid_credentials: 'E-mail, celular ou senha incorretos.',
  too_many_requests: 'Muitas tentativas. Espere um minuto e tente de novo.',
  weak_password: 'A senha precisa ter de 6 a 128 caracteres.',
  invalid_identifier: 'Digite um e-mail ou um celular com DDD.',
  invalid_phone: 'Celular inválido. Use DDD + número.',
  phone_in_use: 'Esse celular já está em outra conta.',
  image_too_large: 'A foto é grande demais.',
  unsupported_image: 'Formato de foto não aceito.',
  code_expired: 'Código expirado. Peça outro.',
  too_many_attempts: 'Muitas tentativas. Peça outro código.',
  store_closed: 'A loja está fechada agora.',
  out_of_range: 'A loja não entrega nesse endereço.',
  out_of_delivery_area: 'A loja não entrega nesse endereço.',
  product_unavailable: 'Um dos produtos não está mais à venda.',
  invalid_transition: 'Esse pedido já mudou de status. Atualize a lista.',
  status_changed_concurrently: 'Esse pedido já mudou de status. Atualize a lista.',
  forbidden: 'Sua conta não tem acesso a essa área.',
  no_store: 'Nenhuma loja ligada a esta conta.',
  missing_cep: 'Falta o CEP no endereço. Edite o endereço na Conta.',
  missing_state: 'Falta a UF no endereço. Edite o endereço na Conta.',
  missing_district: 'Falta o bairro no endereço.',
  lat_lng_required: 'Não achamos esse endereço no mapa. Use "Usar minha localização" ou confira o CEP.',
  out_of_stock: 'Um dos produtos acabou no estoque.',
  below_min_order: 'O pedido não atingiu o valor mínimo da loja.',
  unauthorized: 'Sua sessão expirou. Entre de novo na Conta.',
  not_delivered: 'Só dá para avaliar depois da entrega.',
  too_early_to_report: 'Dá para reportar quando o pedido sair para entrega.',
  images_disabled: 'Envio de fotos ainda não está ligado no servidor.',
  geocode_failed: 'Não achamos esse endereço no mapa. Confira rua, número e cidade.',
  invalid_google_token: 'Não deu para entrar com o Google. Tente de novo.',
  google_not_configured: 'Entrar com o Google ainda não está ligado no servidor.',
};

export class ApiError extends Error {
  constructor(
    public readonly kind: 'network' | 'decoding' | 'server' | 'not_logged_in' | 'no_store',
    public readonly code?: string,
    public readonly status?: number,
  ) {
    super(ApiError.describe(kind, code));
  }

  static describe(kind: ApiError['kind'], code?: string): string {
    switch (kind) {
      case 'network':
        return 'Sem conexão com o servidor.';
      case 'decoding':
        return 'Resposta inesperada do servidor.';
      case 'not_logged_in':
        return 'Entre na sua conta para pedir.';
      case 'no_store':
        return 'Nenhuma loja entrega nesse endereço agora.';
      default:
        return (code && messages[code]) ?? `Erro do servidor (${code ?? 'desconhecido'}).`;
    }
  }
}

/** Texto para mostrar de qualquer erro. */
export function errorMessage(error: unknown, fallback = 'Algo deu errado.'): string {
  if (error instanceof ApiError) return error.message;
  return fallback;
}
