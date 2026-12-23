// Même machine que la page : sur le PC c'est 127.0.0.1, depuis un téléphone c'est l'adresse Wi-Fi du PC
const machine = location.hostname === 'localhost' ? '127.0.0.1' : location.hostname;

export const environment = {
  apiUrl: `http://${machine}:8000/api`,
};
