import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavigationBarComponent } from '@pages/main/navigation-bar/navigation-bar.component';

/** Основной макет приложения с навигацией. */
@Component({
  imports: [NavigationBarComponent, RouterOutlet],
  selector: 'app-shell',
  styleUrl: './app-shell.component.scss',
  templateUrl: './app-shell.component.html',
})
export class AppShellComponent {}
