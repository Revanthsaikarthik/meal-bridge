import zomato from '../assets/company-logo/zomato.png';
import lenskart from '../assets/company-logo/lenskart.png';
import myntra from '../assets/company-logo/myntra.png';
import flipkart from '../assets/company-logo/flipkart.png';
import amazon from '../assets/company-logo/amazon.png';
import swiggy from '../assets/company-logo/swiggy.png';

// User Menu
export const userMenu = [
  {
    name: "Home",
    path: "/",
    icon: "fa-solid fa-house",
  },
  {
    name: "My Donations",
    path: "/my-donations",
    icon: "fa-solid fa-history",
  },
  {
    name: "Rewards",
    path: "/rewards",
    icon: "fa-solid fa-gift",
  },
  {
    name: "Become NGO",
    path: "/apply-ngo",
    icon: "fa-solid fa-handshake-angle",
  },
  {
    name: "About",
    path: "/about",
    icon: "fa-solid fa-info-circle",
  },
];

// NGO Menu
export const ngoMenu = [
    {
    name: "Home",
    path: "/",
    icon: "fa-solid fa-house",
  },
  {
    name: "Food Requests",
    path: "/ngo/requests",
    icon: "fa-solid fa-inbox",
  },
  {
    name: "Ngo Profile",
    path: "/ngo/profile",
    icon: "fa-solid fa-user",
  },
  {
    name: "Chat",
    path: "/ngo/chat",
    icon: "fa-solid fa-comments",
  },
  {
    name: "About",
    path: "/about",
    icon: "fa-solid fa-info-circle",
  },

];

// Admin Menu
export const adminMenu = [
  {
    name: "Home",
    path: "/",
    icon: "fa-solid fa-house",
  },
  {
    name: "NGO Requests",
    path: "/admin/NGORequests",
    icon: "fa-solid fa-user-check",
  },
  {
    name: "Donations",
    path: "/admin/donations",
    icon: "fa-solid fa-chart-pie",
  },
  {
    name: "Create Rewards",
    path: "/admin/rewards",
    icon: "fa-solid fa-gift",
  },
  {
    name: "About",
    path: "/about",
    icon: "fa-solid fa-info-circle",
  },

];

export const cities = [
    "Adoni", "Amadalavalasa", "Amalapuram", "Anakapalle",
    "Anantapur", "Badvel", "Bapatla", "Bethamcherla",
    "Bheemunipatnam", "Bhimavaram", "Bobbili", "Chilakaluripet",
    "Chirala", "Chittoor", "Dharmavaram", "Dhone",
    "Eluru", "Gooty", "Gudivada", "Gudur",
    "Guntakal", "Guntur", "Hindupur", "Ichchapuram",
    "Jaggaiahpet", "Jammalamadugu", "Kadapa", "Kadiri",
    "Kakinada", "Kalyandurg", "Kandukur", "Kavali",
    "Kovvur", "Kuppam", "Kurnool", "Macherla",
    "Machilipatnam", "Madanapalle", "Mandapeta",
    "Mangalagiri", "Markapur", "Nandyal", "Narasannapeta",
    "Narasapur", "Narasaraopet", "Nellore",
    "Nidadavole", "Nuzvid", "Ongole", "Palacole",
    "Palamaner", "Palasa Kasibugga", "Parvathipuram",
    "Pedana", "Peddapuram", "Piduguralla",
    "Pithapuram", "Ponnur", "Proddatur", "Pulivendla",
    "Punganur", "Puttur", "Rajahmundry", "Rajam", "Rajampet",
    "Ramachandrapuram", "Rayachoti", "Rayadurg", "Repalle",
    "Salur", "Samalkot", "Sattenapalle",
    "Srikakulam", "Srikalahasti",
    "Tadepalle", "Tadepalligudem", "Tadpatri",
    "Tanuku", "Tenali", "Tirumala", "Tirupati",
    "Tuni", "Venkatagiri", "Vetapalem", "Vijayawada",
    "Vinukonda", "Visakhapatnam", "Vizianagaram", "Yemmiganur"
];

export const rewards = [
  { id: 1, company: 'Zomato', description: "You don't have to feel hungary. Get 15% instant discount on ordering food.", coin: 100, url: zomato },
  { id: 2, company: 'Lenskart', description: 'Get 25% discount upto ₹500 for buying spectacles over ₹2500.', coin: 150, url: lenskart },
  { id: 3, company: 'Myntra', description: 'Get 15% instant discount on ordering any product over ₹1500 on Myntra.', coin: 175, url: myntra },
  { id: 4, company: 'Flipkart', description: 'Get 25% discount upto ₹400 for buying electronics on Flipkart.', coin: 200, url: flipkart },
  { id: 5, company: 'Amazon', description: 'Get 15% instant discount on ordering electronics on order of above ₹2000', coin: 150, url: amazon },
  { id: 6, company: 'Myntra', description: 'Get 25% instant discount on ordering any product over ₹2500 on Myntra.', coin: 225, url: myntra },
  { id: 7, company: 'Swiggy', description: 'Delivering happiness at your doorstep. Get instant 10% discount on ordering food.', coin: 75, url: swiggy },
  { id: 8, company: 'Lenskart', description: 'Get 15% discount upto ₹300 for buying spectacles over ₹1500.', coin: 125, url: lenskart },
  { id: 9, company: 'Amazon', description: 'Get 18% instant discount on ordering cosmetic products on order of above ₹2000.', coin: 200, url: amazon },
];
