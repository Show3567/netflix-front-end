import { Routes } from '@angular/router';
import { movieItemFnGuard } from './core/guards/movie-item-fn.guard';
import { loginFnGuard } from './core/guards/login-fn.guard';
import { moviesFnGuard } from './core/guards/movies-fn.guard';
import { UserRole } from './services/interfaces/user-auth.interface';

import { movieCreditFnResolver } from './core/resolvers/movie-credit-fn.resolver';
import { movieItemFnResolver } from './core/resolvers/movie-item-fn.resolver';
import { movieItemVideosFnResolver } from './core/resolvers/movie-item-videos-fn.resolver';
import { moviePosterFnResolver } from './core/resolvers/movie-poster-fn.resolver';

import { PageNotFoundComponent } from './pages/page-not-found/page-not-found.component';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { PageOneComponent } from './pages/register/components/page-one/page-one.component';

import { PageTwoComponent } from './pages/register/components/page-two/page-two.component';
import { PageFourComponent } from './pages/register/components/page-four/page-four.component';
import { PageThreeComponent } from './pages/register/components/page-three/page-three.component';
import { PageTwoIiComponent } from './pages/register/components/page-two-ii/page-two-ii.component';
import { MoviesComponent } from './pages/movies/movies.component';
import { MovieItemComponent } from './pages/movie-item/movie-item.component';
import { MyPlayerComponent } from './pages/my-player/my-player.component';

// * ~~~~~~~~~~~~~~~~~~~~~~~~~~~ subrouters ~~~~~~~~~~~~~~~~~~~~~~~~~~~
const notFoundRoutes: Routes = [{ path: '', component: PageNotFoundComponent }];
const homeRoutes: Routes = [{ path: '', component: HomeComponent }];
const loginRoutes: Routes = [
  {
    path: '',
    component: LoginComponent,
    canActivate: [loginFnGuard],
  },
];
const registerRoutes: Routes = [
  {
    path: '',
    component: RegisterComponent,
    children: [
      { path: 'step1', component: PageOneComponent },
      { path: 'step2', component: PageTwoComponent },
      { path: 'step2ii', component: PageTwoIiComponent },
      { path: 'step3', component: PageThreeComponent },
      { path: 'step4', component: PageFourComponent },
      { path: '', redirectTo: 'step1', pathMatch: 'full' },
    ],
  },
];
const moviesRoutes: Routes = [
  {
    path: '',
    component: MoviesComponent,
    canActivate: [moviesFnGuard],
    data: { claimType: [UserRole.ADMIN, UserRole.SUPERUSER, UserRole.USER] },
  },
];
const movieDetailsRoutes: Routes = [
  {
    path: '',
    component: MovieItemComponent,
    canActivate: [movieItemFnGuard],
    data: {
      claimType: [UserRole.ADMIN, UserRole.SUPERUSER],
    },
  },
];

// * ~~~~~~~~~~~~~~~~~~~~~~~~~~~ main router ~~~~~~~~~~~~~~~~~~~~~~~~~~~
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
    data: { renderingMode: 'ssr' },
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./pages/home/home.component').then((c) => c.HomeComponent),
    loadChildren: () => homeRoutes,
    data: { renderingMode: 'ssr' },
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component').then((c) => c.LoginComponent),
    loadChildren: () => loginRoutes,
    data: { renderingMode: 'ssr' },
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./pages/register/register.component').then(
        (c) => c.RegisterComponent,
      ),
    loadChildren: () => registerRoutes,
    data: { renderingMode: 'ssr' },
  },
  // movies and TV shows together
  {
    path: 'browse',
    loadComponent: () =>
      import('./pages/movies/movies.component').then((c) => c.MoviesComponent),
    loadChildren: () => moviesRoutes,
    data: { listType: 'all' },
  },
  {
    path: 'movies',
    loadComponent: () =>
      import('./pages/movies/movies.component').then((c) => c.MoviesComponent),
    loadChildren: () => moviesRoutes,

    /* we cannot use route guard and preloading in the same time! */
    data: {
      preload: true,
      delay: 1000,
      renderingMode: 'ssr',
      listType: 'movie',
    },
  },
  {
    path: 'movies/:id',
    loadComponent: () =>
      import('./pages/movie-item/movie-item.component').then(
        (c) => c.MovieItemComponent,
      ),
    loadChildren: () => movieDetailsRoutes,
    resolve: {
      videos: movieItemVideosFnResolver,
      movie: movieItemFnResolver,
      credits: movieCreditFnResolver,
      posters: moviePosterFnResolver,
    },
    data: { renderingMode: 'ssr', mediaType: 'movie' },
  },
  // TV shows use the same pages and the same access rules as movies
  {
    path: 'tv',
    loadComponent: () =>
      import('./pages/movies/movies.component').then((c) => c.MoviesComponent),
    loadChildren: () => moviesRoutes,
    data: { listType: 'tv' },
  },
  {
    path: 'tv/:id',
    loadComponent: () =>
      import('./pages/movie-item/movie-item.component').then(
        (c) => c.MovieItemComponent,
      ),
    loadChildren: () => movieDetailsRoutes,
    resolve: {
      videos: movieItemVideosFnResolver,
      movie: movieItemFnResolver,
      credits: movieCreditFnResolver,
      posters: moviePosterFnResolver,
    },
    data: { mediaType: 'tv' },
  },

  // footer links without a page of their own yet
  {
    path: 'info/:topic',
    loadComponent: () =>
      import('./pages/info/info.component').then((c) => c.InfoComponent),
  },
  // YouTube videos
  {
    path: 'videos',
    loadComponent: () =>
      import('./pages/videos/videos.component').then((c) => c.VideosComponent),
    canActivate: [moviesFnGuard],
  },

  // {
  //   path: 'my-player',
  //   component: MyPlayerComponent,
  // },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/page-not-found/page-not-found.component').then(
        (c) => c.PageNotFoundComponent,
      ),
    loadChildren: () => notFoundRoutes,
    data: { renderingMode: 'ssr' },
  },
];
