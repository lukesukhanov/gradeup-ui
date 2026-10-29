import { Component } from '@angular/core';
import { NavigationBarComponent } from './navigation-bar/navigation-bar.component';
import { RouterOutlet } from '../../../../node_modules/@angular/router/types/_router_module-chunk';

/** Домашняя страница. */
@Component({
  selector: 'app-home',
  styleUrl: './home.component.scss',
  templateUrl: './home.component.html',
  imports: [NavigationBarComponent, RouterOutlet],
})
export class HomeComponent {}
