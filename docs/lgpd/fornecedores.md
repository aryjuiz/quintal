# Fornecedores e transferência internacional

Quem recebe ou guarda dados do Quintal na M1, para quê e onde. Todos tratam os dados só para prestar o serviço contratado (operadores, LGPD art. 5º, VII). A transferência para os EUA e a França se apoia no art. 33 da LGPD: cláusulas contratuais dos termos de cada fornecedor e consentimento informado na política de privacidade.

Atualize esta tabela antes de ligar qualquer serviço novo.

| Fornecedor                                        | País da empresa | Dado tratado                                                                                                                  | Finalidade                                        | Onde fica                                           |
| ------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------- |
| **Vercel**                                        | EUA             | Tudo que passa pelo app: e-mail, nome, momentos, IP e navegador da sessão; logs sem conteúdo                                  | Hospedagem e funções do app; rotina diária (cron) | Funções em São Paulo (`gru1`); CDN global           |
| **Neon**                                          | EUA             | Banco inteiro: contas, sessões, momentos, consentimentos, histórico da conta                                                  | Banco de dados                                    | São Paulo (`aws-sa-east-1`)                         |
| **Resend**                                        | EUA             | E-mail da pessoa e o link de entrada                                                                                          | Enviar o link mágico                              | EUA                                                 |
| **Cloudflare R2**                                 | EUA             | Backup diário do banco, **cifrado com `age`** (a Cloudflare não tem a chave)                                                  | Cópia de segurança, 14 dias                       | Local automático do R2                              |
| **GitHub**                                        | EUA             | Código; segredos do backup (URL do banco, chaves do R2); o job de backup lê o banco                                           | Código, CI e execução do backup                   | EUA                                                 |
| **Apple iTunes Search**                           | EUA             | Só o termo de busca de música, enviado pelo servidor. **Nenhum dado pessoal**: sem IP, e-mail ou cookie da pessoa             | Achar a música do momento                         | EUA                                                 |
| **Deezer**                                        | França          | Só o termo de busca de música, quando o iTunes falha. **Nenhum dado pessoal**                                                 | Reserva da busca de música                        | União Europeia                                      |
| **Capas de música** (mzstatic.com, dzcdn.net)     | EUA, França     | Só o endereço da capa, pedido pelo servidor (`/_next/image`). **Nenhum dado pessoal**                                         | Mostrar a capa sem o navegador falar com a CDN    | CDNs da Apple e do Deezer                           |
| **Open Library e Wikimedia** (capas do protótipo) | EUA             | Só o endereço de capas, pôsteres e fotos fixos do protótipo `/prototipos/feed`, pedido pelo servidor. **Nenhum dado pessoal** | Imagens do protótipo do feed                      | EUA (o Open Library redireciona para o archive.org) |

## Notas

- **O navegador só fala com o Quintal.** Capas e fotos passam pelo `/_next/image`, e a CSP não libera nenhum outro host. Assim, nenhum desses fornecedores de imagem vê o IP de quem lê.
- **A busca de música** sai do servidor; o termo nunca vai para a URL do Quintal nem para os logs. Prévias de áudio nunca são guardadas, só o snapshot (título, artista, álbum, capa, link).
- **Imagens da Wikipédia** (pôsteres) são de uso restrito: só no protótipo, nunca no produto.

## Pendências

- A página `/privacidade` (versão `2026-12`) cita "Cloudflare (endereço e proteção do site)". Na M1, a Cloudflare guarda só o backup cifrado, e o domínio próprio chega na M3. A página também não cita o iTunes e o Deezer, que não recebem dado pessoal. Cabe à pessoa dona decidir se ajusta o texto agora ou junto com a M3.
