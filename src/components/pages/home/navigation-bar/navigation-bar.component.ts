import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Панель навигации. */
@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navigation-bar',
  styleUrl: './navigation-bar.component.scss',
  templateUrl: './navigation-bar.component.html',
})
export class NavigationBarComponent {}
