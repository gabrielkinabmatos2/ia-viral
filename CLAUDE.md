# Instruções para o Claude

## "lembra da conversa de agora?"
Quando o usuário disser **"lembra da conversa de agora?"** (ou algo parecido), leia
`videos/google-vs-canva/CONTINUAR.md` e continue o trabalho de onde parou, sem pedir para ele repetir nada.

Se esse arquivo não existir no branch atual, ele está no branch `claude/zealous-cannon-bw69qb`:

```bash
git fetch origin claude/zealous-cannon-bw69qb
git show FETCH_HEAD:videos/google-vs-canva/CONTINUAR.md
```
