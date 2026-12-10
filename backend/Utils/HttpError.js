// Saját hibaosztály: a hibaüzenet mellett a HTTP státuszkódot is hordozza.
// A Service réteg ezt dobja, a hibakezelő middleware ebből készít választ.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}
