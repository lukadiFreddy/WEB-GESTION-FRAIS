import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { Auth, Permission } from '../../core/auth';

/** Affiche un élément seulement si le rôle le permet : <button *appPeut="'paiements.annuler'"> */
@Directive({ selector: '[appPeut]' })
export class Peut {
  readonly appPeut = input.required<Permission>();
  private readonly auth = inject(Auth);
  private readonly contenu = inject(TemplateRef);
  private readonly place = inject(ViewContainerRef);

  constructor() {
    effect(() => {
      const visible = this.auth.peut(this.appPeut());
      if (visible && !this.place.length) {
        this.place.createEmbeddedView(this.contenu);
      } else if (!visible) {
        this.place.clear();
      }
    });
  }
}
