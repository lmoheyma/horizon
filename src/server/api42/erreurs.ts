// Erreurs du client de l'API 42. TokenExpired n'est pas une UpstreamError :
// c'est une erreur de session, pas un incident amont.
export class UpstreamError extends Error {
  override name = 'UpstreamError'
}
export class UpstreamUnavailable extends UpstreamError {
  override name = 'UpstreamUnavailable'
}
export class UpstreamMalformed extends UpstreamError {
  override name = 'UpstreamMalformed'
}
export class QuotaExhausted extends UpstreamError {
  override name = 'QuotaExhausted'
}
export class TokenExpired extends Error {
  override name = 'TokenExpired'
}
