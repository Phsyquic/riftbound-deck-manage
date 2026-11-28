# RELEASE-v1.0.0

## Objetivo y participantes

Preparar la entrega remota autorizada. Participaron `/root` (orquestación),
`/root/release_develop` (operación) y `/root/release_testing` (revisión
independiente).

## Resultado técnico

- Auditoría del historial alcanzable: cero patrones de tokens/JWT/secretos y
  cero artefactos privados versionados.
- `main` y la tag anotada `v1.0.0` apuntan a
  `3226623f767311a4bdcf9c346622e73786d59583`.
- Actions: tag `46186177788` SUCCESS y `main` retry `46186176188` SUCCESS.
- Repositorio público: `https://github.com/Phsyquic/riftbound-deck-manage`.
- Production Vercel `dpl_DZEgm4woeKu2b5hWS8o8kYmCixcp`, READY:
  `https://riftbound-deck-manage.vercel.app`; GET anónimo y `/api/auth/status`
  devolvieron 200.
- Supabase Auth quedó con `site_url` y callback `/auth/confirm` en el dominio
  Production; `config diff` posterior no mostró actualizaciones declaradas.
- Production usa el proveedor de cartas desactivado. Riot no ha concedido una
  licencia, clave específica ni aprobación verificable. Sin proveedor no hay
  catálogo ni imágenes remotas nuevas; los mazos y cachés locales se conservan.

## Limitaciones y bloqueo

Vercel Hobby aplica SSO global a Production y Previews. Al desactivarlo para
permitir acceso público anónimo a Production, los Previews previos también
quedaron públicos; no hay ámbito separable disponible en este plan.

Se creó una cuenta demo independiente confirmada con un mazo y una entrada
sintéticos. Su usuario y contraseña no se imprimieron ni registraron: se
guardaron exclusivamente en Windows Credential Manager bajo
`RiftboundDeckManager-v1.0.0-demo`. El procedimiento de recuperación es abrir
Credential Manager > Windows Credentials > Generic Credentials en el perfil
del propietario y consultar esa entrada.
