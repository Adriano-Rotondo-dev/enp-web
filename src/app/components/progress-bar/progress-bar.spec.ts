import { TestBed } from '@angular/core/testing';
import { ProgressBarComponent } from './progress-bar';

describe('ProgressBarComponent', () => {
  it('mostra conteggio e percentuale; con totale 0 resta a 0%', async () => {
    const fixture = TestBed.createComponent(ProgressBarComponent);
    fixture.componentRef.setInput('done', 1);
    fixture.componentRef.setInput('total', 3);
    fixture.componentRef.setInput('text', 'Invio');
    fixture.componentRef.setInput('label', 'Avanzamento');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Invio 1 / 3');
    expect(el.textContent).toContain('33%');
    expect(el.querySelector('[role=progressbar]')?.getAttribute('aria-valuemax')).toBe('3');
    fixture.componentRef.setInput('total', 0);
    await fixture.whenStable();
    expect(el.textContent).toContain('0%');
  });
});
