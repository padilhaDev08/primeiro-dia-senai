# Servidor local para testar o jogo sem o navegador guardar versões antigas.
# Uso: python servidor.py   (depois abra http://localhost:8000)
import http.server, socketserver, sys

PORTA = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

class SemCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('', PORTA), SemCache) as srv:
    print(f'Primeiro Dia rodando em http://localhost:{PORTA}  (Ctrl+C para parar)')
    srv.serve_forever()
