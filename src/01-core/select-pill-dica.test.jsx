/* select-pill-dica.test.jsx — a opção desativada que diz por quê (10/12/2026)
   Usuário: "Ao entrar em combate, deixe as magias sem mecânica em combate
   esmaecidas com um tooltip avisando que elas só possuem caráter narrativo." */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import './helpers.jsx';
import './select-pill.jsx';

describe('SelectPill — dica por opção', () => {
  it('a opção desativada mostra a dica e não se escolhe', () => {
    const onChange = vi.fn();
    const { container } = render(
      <div className="menestrel-ui">
        <window.SelectPill value="m:0" onChange={onChange} options={[
          { value: 'm:0', label: 'Bola de Fogo' },
          { value: 'n:0', label: 'Ler Mentes', disabled: true, dica: 'Esta magia só tem caráter narrativo: ela não tem efeito em combate.' },
        ]} />
      </div>,
    );
    fireEvent.click(container.querySelector('.select-pill-btn'));
    const li = [...document.querySelectorAll('.select-pill-drop li')].find((l) => l.textContent.includes('Ler Mentes'));
    expect(li.className).toContain('disabled');
    fireEvent.mouseEnter(li);
    expect(document.body.textContent).toContain('só tem caráter narrativo');
    fireEvent.click(li);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a batalha põe as magias só narrativas no seletor, desativadas', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const fonte = readFileSync(join(__dirname, '..', '12-batalha', 'batalha.jsx'), 'utf8');
    expect(fonte).toContain('...magiasNarrativas.map((m, i) => ({ value: \'n:\' + i, label: m.nome, disabled: true,');
  });
});
