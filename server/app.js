
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();

/* Middlewares */
app.use(cors());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* View Engine Setup */
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views')); // FIXED: correct views path

/* Ignore favicon requests */
app.use((req, res, next) => {
  if (req.url === "/favicon.ico") {
    return res.status(204).end();
  }
  next();
});

/* Database Connection */
const connectDB = require('./config/mongdb.connection');
connectDB();

/* Routes */
const indexRoute = require('./routes/index.route');
const userRoute = require('./routes/user.route');
const fileRoute = require('./routes/file.route');
const dashboardRoute = require('./routes/dashboard.route');

app.use("/dashboard", dashboardRoute);
app.use("/user", userRoute);
app.use("/file", fileRoute);
app.use("/", indexRoute);

/* Server Start */
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

