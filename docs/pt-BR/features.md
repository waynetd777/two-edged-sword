<!-- source: features.md 7fce9297767f -->

# Recursos

Um app de estudo bíblico para macOS e Windows, para ler Bíblias, comentários, dicionários e livros ao lado das suas próprias notas. Ele já vem com uma biblioteca deles, então funciona sem instalar mais nada: o [guia da Biblioteca](library.md#built-in-modules) lista todos. Ele também lê módulos nos formatos do e-Sword X: os que você mesmo adicionar e, no Mac, a biblioteca do e-Sword X, se você a tiver. Ele nunca os altera: seu diário, destaques e planos ficam guardados à parte.

<!-- github -->
**Conteúdo:** [Primeira execução](#first-run) · [Atualizações](#updates) · [No Windows](#on-windows) · [Como navegar](#getting-around) · [Idiomas](#languages) · [Ajude a revisar uma tradução](#help-check-a-translation) · [Configurações](#settings) · [Sincronizar com o celular](#sync-with-your-phone) · [Licença e créditos](#licence-and-credits)
<!-- /github -->

| Página | O que contém |
|---|---|
| [Primeiros passos](getting-started.md) | Roteiros passo a passo de tudo o que o app faz |
| [Tutoriais](https://two-edged-sword.davies.co.za/tutorials/) | No site: cinco tutoriais, cada um uma tarefa real com uma imagem para cada passo |
| [Leitura](reading.md) | Ler com o painel de estudo, livros e devocionais, Ouvir, músicas para o capítulo |
| [Estudo](study.md) | Comparar traduções, Pesquisar, Estudo de palavras |
| [Traduções e manuscritos](manuscripts.md) | Diferenças em relação à KJV, grego e hebraico, História da KJV, os Targuns e o Talmude |
| [Diário](journal.md) | Entradas vinculadas a versículos, mantidas em sincronia com apps de notas em Markdown como o [Brainstead](https://brainstead.davies.co.za/) e impressas em PDF |
| [Tempo a sós com Deus](quiet-time.md) | Planos de leitura, música de adoração, o lembrete, a barra de menus |
| [Oração](prayer.md) | Sua lista de oração: categorias, pedidos, orações respondidas, orar por tudo |
| [Perguntas](ask.md) | O assistente de IA e o que ele envia |
| [Biblioteca](library.md) | Seus módulos, como adicionar e criar outros |

## Primeira execução

<!-- mac -->
O app é autenticado (notarizado) pela Apple, por isso abre como qualquer outro app para Mac.

Depois disso, o macOS pede permissão uma vez para cada coisa que o app usa:

| Pedido | Quando | Para quê |
|---|---|---|
| Acessar dados de outros apps | Primeira abertura, se o e-Sword X estiver instalado | Ler a biblioteca do e-Sword X |
| Pasta Documentos | Primeira vez que o diário é salvo | O diário, em Documentos › Two-edged Sword |
| Notificações | Ao ativar o lembrete diário | O [lembrete](quiet-time.md#daily-reminder) |
| Controlar o Music | Primeira música de adoração | [Música de adoração](quiet-time.md#worship-music) |

O que for recusado por engano pode ser permitido em Ajustes do Sistema › Privacidade e Segurança.
<!-- /mac -->

<!-- windows -->
O app não tem assinatura de código. Se o Windows disser que protegeu o seu PC ao executar o instalador, clique em **Mais informações** e depois em **Executar assim mesmo**. Ele é instalado só para a sua conta, não precisa de senha de administrador e não pede nenhuma outra permissão.
<!-- /windows -->

## Atualizações

- O app procura uma nova versão uma vez por dia, e logo depois de ser aberto.
- Quando há uma, ele mostra as novidades na próxima vez que a janela estiver em primeiro plano e oferece **Instalar e Reiniciar**, **Depois** (pergunta de novo no dia seguinte) ou **Pular esta versão**. Esc equivale a Depois.
- A instalação mostra o progresso do download, salva o seu trabalho e reinicia o app.
- **Verificar se há atualizações…** verifica na hora. Fica no rodapé das Configurações e no <!-- mac -->menu do app<!-- /mac --><!-- github --> no Mac ou no <!-- /github --><!-- windows -->menu da área de notificação<!-- /windows --><!-- github --> no Windows<!-- /github -->.<!-- windows --> Uma atualização é instalada com uma janela de progresso e reabre o app.<!-- /windows -->
- Uma atualização espera enquanto Perguntas está respondendo ou enquanto o índice de pesquisa está sendo criado.

<!-- windows -->
## No Windows

Funciona do mesmo jeito no Windows, exceto:

| | No Windows |
|---|---|
| Atalhos | Ctrl no lugar de ⌘, como os menus e a ajuda mostram |
| e-Sword | Os módulos do e-Sword para Windows não podem ser lidos: o texto deles é criptografado. Módulos nos formatos do e-Sword X funcionam, na sua pasta de módulos ([Adicionar módulos](library.md#adding-modules)) |
| Seus dados | Em `%APPDATA%\Two-edged Sword`. Desinstalar com **Delete the application data** marcado os remove; seu diário em Documentos permanece |
| Vozes | As do próprio Windows: adicione outras, inclusive em hebraico e grego, como explica [Vozes melhores](reading.md#better-voices) |
| Ortografia | O corretor ortográfico do próprio Windows. A gramática é verificada pelo Harper, como no Mac |
| Músicas de adoração | Os arquivos de música da sua pasta Músicas, tocados pelo app ([Música de adoração](quiet-time.md#worship-music)) |
| A janela | Sem barra de título: minimizar, maximizar e fechar ficam no canto superior direito. Arraste a parte vazia da barra superior para mover a janela e clique duas vezes nela para maximizar. Passe o mouse sobre maximizar para ver os layouts de ajuste do Windows 11 |
| O ícone da barra de menus | Na área de notificação, perto do relógio, com Ajuda e Verificar se há atualizações… |
| Perguntas | Cada ferramenta de IA é instalada na sua conta do Windows ([Perguntas](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Como navegar

| Teclas | O que faz |
|---|---|
| ⌘1 a ⌘9 | Trocar de tela |
| ⌘K | Ir para uma referência, palavra, número Strong's ou comando |
| ⌘[ e ⌘] | Voltar e avançar, para onde você estava |
| ⌘, | Configurações |
| ⌘+ e ⌘− | Texto de leitura maior ou menor: a Bíblia, os livros, o diário e o painel de estudo |
| ⌘P | Tocar ou pausar a leitura em voz alta ([Ouvir](reading.md#listen)) |
| ? ou ⌘? | Ajuda para a tela em que você está |

- **Voltar e avançar** ficam no canto superior esquerdo.
- A **barra lateral** lista seus marcadores e capítulos recentes. Passe o mouse sobre um para ver uma prévia; × o remove. Um capítulo recente abre na Bíblia em que foi lido.
- Passe o mouse sobre qualquer controle para ver o que ele faz.
- O **?** no canto superior direito abre a ajuda ao lado da tela, na parte sobre essa tela. Digite para pesquisar em todos os guias. **Primeiros passos** e **Todos os tópicos** abrem os outros guias. **Perguntar sobre o Two-edged Sword**, no rodapé, pergunta ao assistente. Esc a fecha.
<!-- mac -->
- O menu **Help** também tem **Two-edged Sword Website**. **About Two-edged Sword**, no menu do app, mostra a versão.
<!-- /mac -->

## Idiomas

- **Idioma**, nas [Configurações](app:settings#appearance), muda a interface entre o inglês e outros cinquenta e quatro idiomas. Cada um aparece na própria escrita: Español, 简体中文, العربية, עברית.
- Todos estão totalmente traduzidos, mas a maioria ainda não foi revisada por alguém que fala o idioma, então algumas palavras podem soar estranhas ou estar erradas. O menu marca esses como “ainda não revisado”.
- Os nomes dos livros na barra lateral, no leitor e nos seletores aparecem no idioma da interface: 創世記 em japonês, Бытие em russo.
- Mudar o idioma também muda a tradução padrão para a Bíblia mais usada nesse idioma, quando a sua biblioteca tem uma.
- العربية (árabe), עברית (hebraico) e ܣܘܪܝܝܐ (siríaco) são lidos da direita para a esquerda: todo o layout é espelhado, enquanto cada Bíblia mantém a própria direção.
- Além da Bíblia padrão, o idioma da interface não muda mais nada. Bíblias, comentários e o seu diário continuam nos próprios idiomas, e o que você escreve nunca é traduzido.
- Os guias de ajuda e o app do celular também aparecem no idioma da interface; o app do celular segue o idioma do próprio celular até você escolher outro nas Configurações dele. O menu do app no Mac está em inglês por enquanto.

## Ajude a revisar uma tradução

Se você fala um dos idiomas, pode ajudar outras pessoas a usar o app nele.

- Percorra o app no seu idioma e anote o que estiver errado, confuso ou pouco natural.
- Confira e altere a tradução na [página de tradução](https://translate.two-edged-sword.workers.dev), no seu navegador. Ela mostra o aplicativo em inglês e no seu idioma lado a lado e diz o que fazer.
- Seu nome aparece nas notas da versão quando sai uma nova com as suas alterações.
- Quando alguém revisa um idioma inteiro, a marca “ainda não revisado” é retirada, com o nome da pessoa, se ela quiser.

## Configurações

As seções das Configurações, em ordem:

- **[Aparência](app:settings#appearance)**: tema, [idioma](#languages), fonte e tamanho de leitura, palavras de Jesus em vermelho, inglês sob cada palavra nas Bíblias em grego e hebraico, se os versículos copiados incluem os números, e um versículo por linha ou parágrafos.
- **[Bíblias](app:settings#bibles)**: a tradução padrão, até três favoritas, as colunas de [Comparar](app:compare) e quantos módulos são lidos.
- **[Destaques](app:settings#highlights)**: um nome para cada uma das oito cores, como o tema que você marca com ela (“Promessas”).
- **[Escuta](app:settings#listening)**: a voz, as vozes naturais offline para baixar, as vozes em hebraico, grego e latim, pronúncias, velocidade e, durante a leitura em voz alta: destacar cada palavra, seguir para o próximo capítulo ou entrada do diário, ler os números dos versículos. Também as imagens mostradas enquanto uma música toca, com um versículo sob cada uma e a Bíblia de onde ele vem.
- **[Diário](app:settings#journal)**: onde as entradas são salvas, notas ao lado dos versículos e verificação gramatical.
- **[Assistente de IA](app:settings#ai-assistant)**: quais ferramentas estão instaladas, o modelo padrão, o que Perguntas pode ler e enviar, se ele sugere a próxima pergunta, e suas conversas ([Perguntas](ask.md)).
- **[Tempo a sós com Deus](app:settings#quiet-time)**: o lembrete diário e o que fazer quando você ficar atrasado.
- **[Celulares e tablets](app:settings#phones-and-tablets)**: parear um celular e os aparelhos pareados, com a última sincronização de cada um ([Sincronizar com o celular](#sync-with-your-phone)).
- No final: a versão do app, a licença, **Site** e **Verificar se há atualizações…**.

## Sincronizar com o celular

O app do celular, para iPhone, iPad e Android, mantém estes itens iguais aos deste computador:

- marcadores e destaques
- o diário: entradas escritas ou alteradas no celular são salvas nos arquivos do seu diário aqui
- a lista de oração
- planos de leitura, os dias marcados e as etapas do Tempo a sós com Deus
- os sites devocionais que você adicionou
- Recentes, e o capítulo em que você está em cada livro

As músicas de adoração e o versículo final do dia, escolhidos aqui, são enviados ao celular para tocar e ler.

Para parear um celular ou tablet:

1. Em [Configurações › Celulares e tablets](app:settings#phones-and-tablets), clique em **Mostrar um código de pareamento**.
2. No app do celular, vá a ☰ › Configurações › Sincronização, toque em **Parear com o seu computador** e digite o código.

- O código funciona por 2 minutos, enquanto as Configurações estiverem abertas. Se for digitado errado cinco vezes, ele deixa de funcionar: mostre um novo.
- Enquanto nenhum aparelho estiver pareado nem houver um código na tela, este computador não fica escutando celulares.
- A sincronização é criptografada, então ninguém mais na rede Wi-Fi consegue lê-la.

Depois disso, ela acontece sozinha sempre que o app do celular estiver aberto na mesma rede Wi-Fi deste computador, com o Two-edged Sword em execução aqui.

- Uma alteração feita em um celular chega aos seus outros celulares por meio deste computador.
- Se a mesma coisa foi alterada em dois lugares, vale a alteração mais recente. Uma entrada do diário alterada em dois lugares é guardada duas vezes: a deste computador e a do celular, como cópia com o título “(from iPhone)”.
- A sincronização só remove algo que foi excluído no app. Uma entrada do diário excluída em outro app de notas volta.
- Antes de uma sincronização alterar os arquivos do diário, ela guarda uma cópia deles.
- Se a pasta do diário mudar nas Configurações, as entradas dos celulares são salvas na nova pasta.

Configurações › Celulares e tablets mostra a última sincronização de cada aparelho: “Sincronizado há 2 min · 3 enviados, 1 recebido”, ou por que ela falhou. Quando algo não está certo, um ponto aparece em **Configurações** na barra lateral. Âmbar significa que a última sincronização de um aparelho falhou ou que ele não sincroniza há mais de uma semana; vermelho significa que ele precisa de você. A dica do ponto diz qual é o aparelho; clicar nele abre Celulares e tablets.

## Licença e créditos

O Two-edged Sword é software livre sob a GNU General Public License, versão 3 ou posterior.

- Você pode usá-lo, compartilhá-lo e alterá-lo.
- Tudo o que você repassar, alterado ou não, deve continuar livre sob a mesma licença, com o código-fonte.
- Ele não tem nenhuma garantia.
- A licença está em `LICENSE` no código-fonte e em [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

As Bíblias e os livros mantêm os próprios termos:

| O quê | Termos |
|---|---|
| Os módulos integrados | Domínio público, a maioria. O ⓘ de cada módulo na tela Biblioteca diz de onde ele vem. As capas são desenhadas para o app, com fontes do Google Fonts (SIL Open Font License). Com licença aberta: os lugares, as referências cruzadas e os lugares nos mapas do OpenBible.info (CC BY), o inglês palavra por palavra do STEPBible (CC BY), as formas das palavras da Septuaginta do GLAUx no LXX-Brenton+ (CC BY-SA), a Bíblia hebraica de Ginsburg (Apache 2.0 e GPL 3), o Miqra segundo a Massorá, do Wikisource hebraico (CC BY-SA). Só para uso não comercial: Vulg-C+, cuja marcação vem de um modelo treinado no treebank PROIEL (CC BY-NC-SA), e Targum+ e Ps-Jon+, cujo inglês vem em parte de uma digitalização do dicionário de Jastrow (CC BY-NC); deixe os três fora de qualquer versão vendida |
| Módulos criados com os scripts do código-fonte | Conforme cada script indica: a maioria em domínio público ou CC BY (STEPBible, Open Scriptures), alguns para estudo pessoal |
| Os módulos do e-Sword X | A licença do e-Sword: lidos onde o e-Sword os guarda, nunca copiados |
| As vozes naturais offline | Kokoro: Apache 2.0 (seus dados do eSpeak NG, GPL 3). Hebraico (BlueTTS): MIT, seu decodificador de áudio BigScience OpenRAIL-M, vocalização pelo RenikudPlus (Apache 2.0), vozes do LibriTTS-R (CC BY 4.0). Grego (Pocket): CC BY 4.0, do Pocket TTS da Kyutai, vozes do Mozilla Common Voice (CC0). Elas não podem ser usadas para se passar por uma pessoa real, nem para apresentar o que dizem como uma gravação real |

As fontes do app estão sob a SIL Open Font License.

Obrigado a Rick Meyers pelo e-Sword ([Obrigado ao e-Sword](library.md#thanks-to-e-sword)).

Obrigado a Tony Liu ([feitonyliu](https://github.com/feitonyliu)) pelas traduções do app para 55 idiomas e pelas vozes naturais offline em dez idiomas.
