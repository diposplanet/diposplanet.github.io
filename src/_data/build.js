// Build flags. PREVIEW=1 npm run build makes a review copy for Dipo: it shows the
// "For Dipo to fill in" questions on case-study pages. The live site never sets it.
export default { preview: process.env.PREVIEW === "1" };
