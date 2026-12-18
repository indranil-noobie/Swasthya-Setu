// Well-known government and private hospitals in West Bengal, grouped by location. This is a curated list, not every facility.
// Anything missing can be entered with the Other option on the form.
export type Hospital={name:string;type:'Government'|'Private'};
export const hospitalGroups:{location:string;hospitals:Hospital[]}[]=[
 {location:"Kolkata",hospitals:[{name:"Medical College and Hospital, Kolkata",type:'Government'},{name:"NRS Medical College and Hospital",type:'Government'},{name:"R G Kar Medical College and Hospital",type:'Government'},{name:"Calcutta National Medical College and Hospital",type:'Government'},{name:"SSKM Hospital (IPGMER)",type:'Government'},{name:"School of Tropical Medicine",type:'Government'},{name:"Chittaranjan National Cancer Institute",type:'Government'},{name:"B C Roy Memorial Hospital for Children",type:'Government'},{name:"Infectious Diseases and Beliaghata General Hospital",type:'Government'},{name:"M R Bangur Hospital",type:'Government'},{name:"ESI Hospital, Maniktala",type:'Government'},{name:"Apollo Gleneagles Hospitals",type:'Private'},{name:"Apollo Multispeciality Hospitals, Kankurgachi",type:'Private'},{name:"Fortis Hospital, Anandapur",type:'Private'},{name:"Manipal Hospitals, Mukundapur",type:'Private'},{name:"Manipal Hospitals, Dhakuria",type:'Private'},{name:"Manipal Hospitals, Broadway",type:'Private'},{name:"AMRI Hospitals, Dhakuria",type:'Private'},{name:"AMRI Hospitals, Salt Lake",type:'Private'},{name:"AMRI Hospitals, Mukundapur",type:'Private'},{name:"Narayana Superspeciality Hospital (RN Tagore), Mukundapur",type:'Private'},{name:"Woodlands Multispeciality Hospital",type:'Private'},{name:"Belle Vue Clinic",type:'Private'},{name:"Calcutta Medical Research Institute (CMRI)",type:'Private'},{name:"Ruby General Hospital",type:'Private'},{name:"B M Birla Heart Research Centre",type:'Private'},{name:"CK Birla Hospital",type:'Private'},{name:"Peerless Hospital",type:'Private'},{name:"Desun Hospital",type:'Private'},{name:"Medica Superspecialty Hospital",type:'Private'},{name:"Charnock Hospital",type:'Private'},{name:"B P Poddar Hospital",type:'Private'},{name:"Park Clinic",type:'Private'},{name:"Tata Medical Center, Rajarhat",type:'Private'}]},
 {location:"Howrah",hospitals:[{name:"Sarat Chandra Chattopadhyay Government Medical College and Hospital",type:'Government'},{name:"Howrah District Hospital",type:'Government'},{name:"Westbank Hospital",type:'Private'}]},
 {location:"North 24 Parganas",hospitals:[{name:"Barasat Government Medical College and Hospital",type:'Government'},{name:"Sagore Dutta Hospital, Kamarhati",type:'Government'},{name:"ILS Hospitals, Dumdum",type:'Private'}]},
 {location:"South 24 Parganas",hospitals:[{name:"Diamond Harbour Government Medical College and Hospital",type:'Government'},{name:"Canning Sub Division Hospital",type:'Government'}]},
 {location:"Hooghly",hospitals:[{name:"Prafulla Chandra Sen Government Medical College and Hospital, Arambagh",type:'Government'}]},
 {location:"Nadia",hospitals:[{name:"College of Medicine and JNM Hospital, Kalyani",type:'Government'},{name:"AIIMS Kalyani",type:'Government'},{name:"Krishnanagar District Hospital",type:'Government'}]},
 {location:"Purba Bardhaman",hospitals:[{name:"Burdwan Medical College and Hospital",type:'Government'}]},
 {location:"Paschim Bardhaman (Asansol, Durgapur)",hospitals:[{name:"Asansol District Hospital",type:'Government'},{name:"Asansol Super Specialty Hospital",type:'Government'},{name:"Durgapur Sub Division Hospital",type:'Government'},{name:"Mission Hospital, Durgapur",type:'Private'}]},
 {location:"Birbhum",hospitals:[{name:"Rampurhat Government Medical College and Hospital",type:'Government'},{name:"Suri District Hospital",type:'Government'}]},
 {location:"Bankura",hospitals:[{name:"Bankura Sammilani Medical College and Hospital",type:'Government'}]},
 {location:"Purulia",hospitals:[{name:"Deben Mahata Government Medical College and Hospital",type:'Government'}]},
 {location:"Jhargram",hospitals:[{name:"Jhargram Government Medical College and Hospital",type:'Government'}]},
 {location:"Paschim Medinipur",hospitals:[{name:"Midnapore Medical College and Hospital",type:'Government'}]},
 {location:"Purba Medinipur",hospitals:[{name:"Tamluk District Hospital",type:'Government'}]},
 {location:"Murshidabad",hospitals:[{name:"Murshidabad Medical College and Hospital, Berhampore",type:'Government'}]},
 {location:"Malda",hospitals:[{name:"Malda Medical College and Hospital",type:'Government'}]},
 {location:"Uttar Dinajpur",hospitals:[{name:"Raiganj Government Medical College and Hospital",type:'Government'}]},
 {location:"Dakshin Dinajpur",hospitals:[{name:"Balurghat District Hospital",type:'Government'}]},
 {location:"Darjeeling (Siliguri)",hospitals:[{name:"North Bengal Medical College and Hospital, Sushrutanagar",type:'Government'},{name:"Siliguri District Hospital",type:'Government'},{name:"Darjeeling District Hospital",type:'Government'},{name:"Neotia Getwel Healthcare Centre, Siliguri",type:'Private'},{name:"Medica North Bengal Clinic, Siliguri",type:'Private'}]},
 {location:"Kalimpong",hospitals:[{name:"Kalimpong District Hospital",type:'Government'}]},
 {location:"Jalpaiguri",hospitals:[{name:"Jalpaiguri Government Medical College and Hospital",type:'Government'}]},
 {location:"Cooch Behar",hospitals:[{name:"Coochbehar Government Medical College and Hospital",type:'Government'}]},
 {location:"Alipurduar",hospitals:[{name:"Alipurduar District Hospital",type:'Government'}]},
];
