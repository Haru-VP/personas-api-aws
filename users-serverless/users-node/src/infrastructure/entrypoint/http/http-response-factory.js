const HTTP_OK = 200;
const HTTP_NO_CONTENT = 204;
const APPLICATION_JSON = 'application/json; charset=utf-8';
const APPLICATION_PROBLEM_JSON = 'application/problem+json; charset=utf-8';
const SECURITY_HEADERS = Object.freeze({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
const PROBLEM_TYPE = 'about:blank';
const DEFAULT_PROBLEM_TITLE = 'Error';
const PROBLEM_TITLES = new Map([
  [400, 'Solicitud inválida'],
  [404, 'Recurso no encontrado'],
  [409, 'Conflicto'],
  [500, 'Error interno del servidor'],
]);

const jsonResponse = (statusCode, contentType, body) => ({
  statusCode,
  headers: { 'Content-Type': contentType, ...SECURITY_HEADERS },
  body: JSON.stringify(body),
});

export class HttpResponseFactory {
  ok(body) {
    return jsonResponse(HTTP_OK, APPLICATION_JSON, body);
  }

  noContent() {
    return { statusCode: HTTP_NO_CONTENT, headers: { ...SECURITY_HEADERS } };
  }

  problem(statusCode, detail, instance) {
    return jsonResponse(statusCode, APPLICATION_PROBLEM_JSON, {
      type: PROBLEM_TYPE,
      title: PROBLEM_TITLES.get(statusCode) ?? DEFAULT_PROBLEM_TITLE,
      status: statusCode,
      detail,
      instance,
    });
  }
}
