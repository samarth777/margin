const papers=[
 ['vaswani2017','Attention Is All You Need','Vaswani et al., 2017','1706.03762'],
 ['hu2021','LoRA: Low-Rank Adaptation of Large Language Models','Hu et al., 2021','2106.09685'],
 ['liu2023','Lost in the Middle: How Language Models Use Long Contexts','Liu et al., 2023','2307.03172']
].map(([key,title,author,id])=>({key,title,author,url:'https://arxiv.org/abs/'+id}))
const paperText=p=>p.author+'. '+p.title+'. '+p.url
const examples=[
 {kind:'Reading note',title:'Why divide by √d?',refs:[paperText(papers[0])],body:`Two attention heads see the same tokens. One has four times as many dimensions. Should it be twice as confident?

$$
\\operatorname{Attention}(Q,K,V)=\\operatorname{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V
$$

The denominator in scaled dot-product attention [1] is easier to remember if I start with the variance.

## A back-of-the-envelope check

Suppose each coordinate is independent, centered, and has unit variance. Each product $q_i k_i$ has variance one. Sum 64 products and the standard deviation is 8. Sum 256 and it grows to 16.

Dividing by $\\sqrt{d_k}$ brings both back to one. Without it, increasing width alone can sharpen the softmax.

## Where this argument breaks

Learned queries and keys can be correlated. I want to plot the standard deviation of the scaled logits by layer, excluding masked positions. Does it still hover near one?`},
 {kind:'Experiment log',title:'When does rank stop helping?',refs:[paperText(papers[1])],body:`**Pilot · Illustrative data** — A small LoRA sweep [1] for a support-ticket classifier. Same split, seed, token budget and target modules. Hold $\\alpha/r$ at two.

| Rank | Macro F1 | Peak memory |
| ---: | ---: | ---: |
| 4 | 0.811 | 9.6 GB |
| 8 | 0.827 | 9.9 GB |
| 16 | 0.829 | 10.5 GB |
| 32 | 0.828 | 11.7 GB |

## Decision

Take ranks 8 and 16 forward. The extra 0.002 at rank 16 could disappear with a different seed. Check the rare billing class separately before choosing the smaller adapter.

`+"\`\`\`python\n"+`for seed in (11, 23, 47, 83, 97):
    for rank in (8, 16):
        train(seed=seed, r=rank, alpha=2 * rank)
`+"\`\`\`"+`

## Next run

Save predictions by example ID. Compare paired differences on the same validation examples. Keep the test split sealed until rank selection is complete.`},
 {kind:'Study design',title:'Does the middle disappear?',refs:[paperText(papers[2])],body:`A retriever found the right paragraph. The model still got the date wrong. Was the paragraph buried in the middle of the prompt? [1]

## Move one thing

Build 100 prompts, each with one answer-bearing passage and 19 distractors. For each question, move the answer to position 1, 10 or 20. Keep the distractors in order. Check that every version fits before decoding.

## Measure the dip

$$
\\Delta = \\frac{A_1 + A_{20}}{2} - A_{10}
$$

Here $A_i$ is exact-match accuracy at position $i$. Bootstrap whole questions so the three versions stay together.

## Try to disprove it

Repeat with the query at both ends. If the dip shrinks, test whether repeating the question alone explains the improvement. Include a no-evidence control to catch answers the model already knows.

**Before running** — Freeze the normalization rules for dates. “June 3” and “3 June” should score identically.`}]
const templates=[
 ['Reading note','## Main claim\n\n\n## Evidence\n\n\n## What I would challenge\n\n\n## Follow-up\n\n'],
 ['Experiment log','## Hypothesis\n\n\n## Setup\n\nCommit: \nDataset: \nSeeds: \n\n## Results\n\n| Run | Metric | Cost |\n| --- | ---: | ---: |\n| Baseline | | |\n| Variant | | |\n\n## Decision\n\n'],
 ['Study design','## Question\n\n\n## Intervention and controls\n\n\n## Primary metric\n\n\n## What would change my mind?\n\n']
]
