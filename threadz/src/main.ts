if (new URLSearchParams(location.search).get('react-preview') === '1') {
  import('./react-entry');
} else {
  import('./legacy-entry');
}