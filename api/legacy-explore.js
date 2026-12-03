export default function handler(req,res){
 res.setHeader('Location','https://www.merkmarketplace.com/');
 res.setHeader('Cache-Control','public, max-age=300');
 return res.status(308).end();
}
