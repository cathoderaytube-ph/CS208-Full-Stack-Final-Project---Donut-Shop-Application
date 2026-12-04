# CS208 Full Stack Final Project - Donut Shop Application

- Name: Cherrie Rose Taltala
- GitHub: https://github.com/cathoderaytube
- Term: Fall 2026

## Project Description

This is my full-stack application for CS208, built with node.js. I built a web
application for Downtown Donuts, a small family-owned donut and coffee shop,
that allows users to view the menu, read the shop's story, order donuts online
through delivery services, and read and post customer comments. The application uses Express for the backend and MariaDB (MySQL) for the
database. Please read the following instructions carefully because some of the
setup only needs to be done once.

## Install the Database

To set up the database, run the `install_db.sh` script in the setup_scripts
directory. This script will install MariaDB and start the server running. You
only need to run this script once per Codespace.

```bash
./setup_scripts/install_db.sh
```

Use the following for questions that the script asks:

```bash
Switch to unix_socket authentication [Y/n] n
Change the root password? [Y/n] Y
Set the password to 12345
Remove anonymous users? [Y/n] Y
Disallow root login remotely? [Y/n] Y
Remove test database and access to it? [Y/n] Y
Reload privilege tables now? [Y/n] Y
```

Test to make sure the db is running:

```bash
sudo service mariadb status
```

You should see something similar to what is shown below.

```bash
* /usr/bin/mariadb-admin  Ver 10.0 Distrib 10.11.14-MariaDB, for debian-linux-gnu on x86_64
Copyright (c) 2000, 2018, Oracle, MariaDB Corporation Ab and others.

Server version          10.11.14-MariaDB-0ubuntu0.24.04.1
Protocol version        10
Connection              Localhost via UNIX socket
UNIX socket             /run/mysqld/mysqld.sock
Uptime:                 2 min 11 sec

Threads: 1  Questions: 77  Slow queries: 0  Opens: 33  Open tables: 26  Queries per second avg: 0.587
```

## Create the Database Tables

Create the initial tables by running the following command:

```bash
sudo mysql -u root -p < ./setup_scripts/create_comments_table.sql
```

Refer to the create_comments_table.sql file for details about the table and its fields.

Check to make sure the tables were created correctly

```bash
mysql -u root -p -e 'show databases;'
```

```bash
Enter password:
+--------------------+
| Database           |
+--------------------+
| cs208demo          |
| information_schema |
| mysql              |
| performance_schema |
| sys                |
+--------------------+
```

## Tests
```bash
node --test test/validation.test.js
```

## Install Dependencies

Install the required dependencies using npm:

```bash
npm install
```

## Run the Application

Start the application using the following command:

```bash
npm start
```

## Access the Application

On Codespaces, you can access the application by forwarding port 3000. Open the
forwarded port in your browser to view the application.

# Resources

- [Troubleshooting](docs/TROUBLESHOOT.md)
- [Citations](docs/CITATIONS.md)
- [Demo script](docs/DEMO_SCRIPT.md)